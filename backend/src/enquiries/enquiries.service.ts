import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateEnquiryDto } from './dto/enquiry.dto';
import { Enquiry, EnquiryDocument, EnquiryStatus } from './schemas/enquiry.schema';
import { DeletedItemsService } from '../deleted-items/deleted-items.service';

@Injectable()
export class EnquiriesService {
  private readonly logger = new Logger(EnquiriesService.name);

  constructor(
    @InjectModel(Enquiry.name) private enquiryModel: Model<EnquiryDocument>,
    private deletedItemsService: DeletedItemsService,
    private config: ConfigService,
  ) {}

  async create(dto: CreateEnquiryDto) {
    const email = String(dto.email || '').trim().toLowerCase();
    if (!email) throw new BadRequestException('Email address is required');

    const enquiry = await this.enquiryModel.create({
      notificationStatus: 'pending',
      name: dto.name?.trim(),
      email,
      phone: dto.phone?.trim(),
      subject: dto.subject?.trim(),
      message: dto.message?.trim(),
      city: dto.city?.trim(),
      pinCode: dto.pinCode,
      source: dto.source?.trim() || 'contact-us',
      product: dto.product?.trim(),
    });
    // Persistence is complete. A failed or interrupted attempt can be retried in Admin.
    void this.sendNotification(String(enquiry._id)).catch(() =>
      this.logger.warn(`Notification attempt interrupted for enquiry ${enquiry._id}`),
    );
    return enquiry;
  }

  async sendNotification(id: string) {
    this.validateObjectId(id);
    const attemptAt = new Date();
    const enquiry = await this.enquiryModel.findOneAndUpdate({
      _id: id,
      $or: [
        { notificationStatus: { $in: ['pending', 'failed'] } },
        { notificationStatus: 'sending', notificationAttemptAt: { $lt: new Date(Date.now() - 60000) } },
      ],
    }, { $set: { notificationStatus: 'sending', notificationAttemptAt: attemptAt } }, { new: true });
    if (!enquiry) throw new ConflictException('Email is already being sent or cannot be retried');

    let status = 'failed';
    try {
      const host = this.config.get<string>('ENQUIRY_SMTP_HOST');
      const servername = this.config.get<string>('ENQUIRY_SMTP_TLS_SERVERNAME') || host;
      const user = this.config.get<string>('ENQUIRY_SMTP_USER');
      const pass = this.config.get<string>('ENQUIRY_SMTP_PASSWORD');
      const port = Number(this.config.get<string>('ENQUIRY_SMTP_PORT') || 465);

      if (!host || !user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Invalid enquiry SMTP configuration');
      }

      const smtp = createTransport({
        host,
        port,
        secure: port === 465,
        requireTLS: port !== 465,
        auth: { user, pass },
        tls: { servername },
        dnsTimeout: 10000,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

      const fields = [
        ['Enquiry ID', id],
        ['Source', enquiry.source],
        ['Name', enquiry.name],
        ['Email', enquiry.email],
        ['Phone', enquiry.phone],
        ['Subject', enquiry.subject],
        ['Product', enquiry.product],
        ['City', enquiry.city],
        ['PIN code', enquiry.pinCode],
        ['Message', enquiry.message],
      ].filter(([, value]) => value);
      const rows = fields.map(([label, value]) => {
        const safeValue = String(value)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\r\n|\r|\n/g, '<br>');
        return `<tr>
          <th scope="row" style="padding:10px 12px;border:1px solid #ddd;background:#f6f6f6;text-align:left;vertical-align:top">${label}</th>
          <td style="padding:10px 12px;border:1px solid #ddd;overflow-wrap:anywhere">${safeValue}</td>
        </tr>`;
      }).join('');
      const result = await smtp.sendMail({
        from: { name: 'Royace Lighting Website', address: user },
        to: user,
        replyTo: { name: '', address: enquiry.email },
        subject: 'New Royace Lighting website enquiry',
        text: fields.map(([label, value]) => `${label}: ${value}`).join('\n'),
        html: `<h2 style="font-family:Arial,sans-serif">New Royace Lighting enquiry</h2>
          <table style="width:100%;max-width:640px;border-collapse:collapse;font:14px Arial,sans-serif">
            <tbody>${rows}</tbody>
          </table>`,
      });
      if (result.accepted.length > 0) status = 'accepted';
    } catch {
      this.logger.warn(`Notification request failed for enquiry ${id}`);
    }
    await this.enquiryModel.updateOne({ _id: id, notificationAttemptAt: attemptAt }, {
      $set: { notificationStatus: status },
    });
    return { notificationStatus: status };
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    read?: string;
  }) {
    const pageNum = Math.max(1, Number(query.page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const filter: any = {};

    if (query.status && Object.values(EnquiryStatus).includes(query.status as EnquiryStatus)) {
      filter.status = query.status;
    }

    if (query.read === 'true') filter.isRead = true;
    if (query.read === 'false') filter.isRead = false;

    const cleanedSearch = query.search?.trim();
    if (cleanedSearch) {
      const regex = new RegExp(this.escapeRegex(cleanedSearch), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { subject: regex },
        { message: regex },
        { city: regex },
        { pinCode: regex },
        { product: regex },
      ];
    }

    const [enquiries, total] = await Promise.all([
      this.enquiryModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      this.enquiryModel.countDocuments(filter),
    ]);

    return {
      enquiries: enquiries.map((enquiry) => {
        // Earlier homepage submissions stored the location in the message field.
        const location = enquiry.source === 'homepage-enquiry' && !enquiry.city && !enquiry.pinCode
          ? enquiry.message?.match(/^City: (.+)\r?\nPIN code: ([1-9][0-9]{5})$/)
          : null;
        return location
          ? { ...enquiry, city: location[1].trim(), pinCode: location[2], message: undefined }
          : enquiry;
      }),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    };
  }

  async getStats() {
    const [total, unread, newCount, contacted, inProgress, closed] = await Promise.all([
      this.enquiryModel.countDocuments(),
      this.enquiryModel.countDocuments({ isRead: false }),
      this.enquiryModel.countDocuments({ status: EnquiryStatus.NEW }),
      this.enquiryModel.countDocuments({ status: EnquiryStatus.CONTACTED }),
      this.enquiryModel.countDocuments({ status: EnquiryStatus.IN_PROGRESS }),
      this.enquiryModel.countDocuments({ status: EnquiryStatus.CLOSED }),
    ]);

    return { total, unread, new: newCount, contacted, inProgress, closed };
  }

  async markRead(id: string) {
    this.validateObjectId(id);
    const enquiry = await this.enquiryModel.findByIdAndUpdate(
      id,
      { $set: { isRead: true, readAt: new Date() } },
      { new: true },
    );
    if (!enquiry) throw new NotFoundException('Enquiry not found');
    return enquiry;
  }

  async updateStatus(id: string, status: EnquiryStatus) {
    this.validateObjectId(id);
    const enquiry = await this.enquiryModel.findByIdAndUpdate(
      id,
      { $set: { status, isRead: true, readAt: new Date() } },
      { new: true, runValidators: true },
    );
    if (!enquiry) throw new NotFoundException('Enquiry not found');
    return enquiry;
  }

  async remove(id: string) {
    this.validateObjectId(id);
    const enquiry = await this.enquiryModel.findById(id);
    if (!enquiry) throw new NotFoundException('Enquiry not found');
    await this.deletedItemsService.archiveDocument(
      enquiry,
      'enquiry',
      enquiry.subject || enquiry.email || enquiry.name || String(enquiry._id),
    );
    await this.enquiryModel.findByIdAndDelete(id);
    return { id };
  }

  private validateObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid enquiry id');
  }

  private escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
