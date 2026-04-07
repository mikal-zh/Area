import { AreaParameter, IReaction } from '../interfaces';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserArea } from '@prisma/client';
import axios from 'axios';

/**
 * SMS Reaction Service using Twilio
 *
 * Required environment variables:
 * - TWILIO_ID: Your Twilio Account SID
 * - TWILIO_AUTH: Your Twilio Auth Token
 * - TWILIO_NUMBER: Your Twilio phone number (format: +1234567890)
 *
 * Get these from: https://console.twilio.com/
 */
@Injectable()
export class SendSmsReaction implements IReaction {
    private readonly logger = new Logger(SendSmsReaction.name);
    name = 'send_sms';
    description = 'Send an SMS message to a phone number';
    serviceName = 'sms';
    displayName = 'SMS Sender';
    parameters: AreaParameter[] = [
        { name: 'Phone Number', type: 'string', required: true },
        { name: 'Message', type: 'string', required: true }
    ];
    scope = [];

    constructor(private readonly configService: ConfigService) {}

    async execute(config: any, userArea: UserArea): Promise<void> {
        try {
            // Support both naming conventions: "Phone Number" or "phoneNumber", "Message" or "message"
            const phoneNumber = config['Phone Number'] || config.phoneNumber;
            const message = config['Message'] || config.message;

            if (!phoneNumber || !message) {
                throw new Error('Missing required SMS configuration: phoneNumber and message are required');
            }

            const twilioSid = this.configService.get('TWILIO_ID');
            const twilioAuthToken = this.configService.get('TWILIO_AUTH');
            const twilioNumber = this.configService.get('TWILIO_NUMBER');

            if (!twilioSid || !twilioAuthToken || !twilioNumber) {
                throw new Error('Twilio configuration missing. Please set TWILIO_ID, TWILIO_AUTH, and TWILIO_NUMBER in your environment');
            }
            let formattedPhoneNumber = phoneNumber.trim();
            if (!formattedPhoneNumber.startsWith('+')) {
                formattedPhoneNumber = `+1${formattedPhoneNumber.replace(/\D/g, '')}`;
            }

            const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;

            const formData = new URLSearchParams();
            formData.append('From', twilioNumber);
            formData.append('To', formattedPhoneNumber);
            formData.append('Body', message);

            const response = await axios.post(url, formData, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Authorization': `Basic ${Buffer.from(`${twilioSid}:${twilioAuthToken}`).toString('base64')}`
                }
            });

            this.logger.log(`SMS sent successfully to ${formattedPhoneNumber}. Message SID: ${response.data.sid}`);
            console.log(`📱 SMS sent to ${formattedPhoneNumber}: "${message}"`);
        } catch (error) {
            this.logger.error(`Failed to send SMS: ${error.message}`, error.stack);
            throw error;
        }
    }
}