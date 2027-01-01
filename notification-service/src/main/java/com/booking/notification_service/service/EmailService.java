package com.booking.notification_service.service;

import com.booking.notification_service.dto.BookingNotificationRequest;
import com.booking.notification_service.dto.EmailTemplateData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.core.io.ClassPathResource;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;

    @Value("${spring.mail.from:noreply@booking.com}")
    private String fromEmail;
    
    @Value("${notification.company.name:Travel Booking Company}")
    private String companyName;

    public boolean sendEmail(String to, String subject, String content) {
        try {
            log.info("Sending email to: {} with subject: {}", to, subject);
            
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(content);
            
            mailSender.send(message);
            
            log.info("Email sent successfully to: {}", to);
            return true;
            
        } catch (Exception e) {
            log.error("Failed to send email to: {} with subject: {}", to, subject, e);
            return false;
        }
    }

    public boolean sendStyledEmail(String to, String subject, String content) {
        String html = """
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="margin:0;padding:32px 16px;background-color:#f4f8ff;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#172b50;line-height:1.6;">
                <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #dce8f8;box-shadow:0 10px 35px rgba(73,115,177,0.10);">
                    <div style="background:linear-gradient(135deg,#c7f16a 0%%,#ffffff 35%%,#a9c9f2 65%%,#6197df 100%%);padding:36px 32px 30px;text-align:center;">
                        <img src="cid:liberasen-logo" alt="Liberasen" width="160" style="display:block;width:160px;height:auto;margin:0 auto 14px;">
                        <div style="font-size:20px;font-weight:800;color:#172b50;">%s</div>
                        <div style="font-size:13px;color:#3d5a80;margin-top:6px;">Liberasen</div>
                    </div>
                    <div style="padding:32px;">
                        <div style="background:#f8fbff;border:1px solid #dce8f8;padding:24px;font-size:15px;color:#33475f;white-space:pre-line;">%s</div>
                    </div>
                    <div style="background:#f8fbff;border-top:1px solid #dce8f8;padding:24px 32px;text-align:center;">
                        <img src="cid:liberasen-logo" alt="Liberasen" width="110" style="display:inline-block;width:110px;height:auto;margin-bottom:10px;">
                        <p style="margin:6px 0;font-size:13px;color:#64748b;">%s</p>
                        <p style="margin:10px 0 0;font-size:12px;color:#94a3b8;">This email was sent automatically, please do not reply to it.</p>
                    </div>
                </div>
            </body>
            </html>
            """.formatted(escapeHtml(subject), escapeHtml(content), escapeHtml(companyName));

        return sendHtmlEmail(to, subject, html);
    }

    private static String escapeHtml(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    public boolean sendHtmlEmail(String to, String subject, String htmlContent) {
        try {
            log.info("Sending HTML email to: {} with subject: {}", to, subject);
            
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            helper.addInline("liberasen-logo", new ClassPathResource("images/liberasen-logo.png"));
            
            mailSender.send(message);
            
            log.info("HTML email sent successfully to: {}", to);
            return true;
            
        } catch (MessagingException e) {
            log.error("Failed to send HTML email to: {} with subject: {}", to, subject, e);
            return false;
        }
    }
    
    public boolean sendBookingConfirmationEmail(BookingNotificationRequest request) {
        try {
            log.info("Sending booking confirmation email to: {} for booking type: {}", 
                    request.getUserEmail(), request.getBookingType());

            EmailTemplateData templateData = createEmailTemplateData(request);

            Context context = new Context();
            context.setVariable("data", templateData);

            String htmlContent = templateEngine.process("email/booking-confirmation", context);

            String subject = createBookingSubject(request);

            return sendHtmlEmail(request.getUserEmail(), subject, htmlContent);
            
        } catch (Exception e) {
            log.error("Failed to send booking confirmation email to: {}", request.getUserEmail(), e);
            return false;
        }
    }
    
    private EmailTemplateData createEmailTemplateData(BookingNotificationRequest request) {
        log.info("Creating email template data for user: {} {}, email: {}", 
                request.getFirstName(), request.getLastName(), request.getUserEmail());
        
        EmailTemplateData data = new EmailTemplateData();
        data.setFirstName(request.getFirstName());
        data.setLastName(request.getLastName());
        data.setCompanyName(companyName);
        data.setBookingType(request.getBookingType());
        data.setBookingDate(request.getBookingDate());
        data.setTotalAmount(request.getTotalAmount());
        data.setCurrency(request.getCurrency() != null ? request.getCurrency() : "USD");
        
        log.info("Template data created: firstName={}, lastName={}, bookingType={}, totalAmount={}", 
                data.getFirstName(), data.getLastName(), data.getBookingType(), data.getTotalAmount());

        if ("HOTEL".equals(request.getBookingType())) {
            data.setHotelName(request.getHotelName());
            data.setRoomNumber(request.getRoomNumber());
            data.setRoomType(request.getRoomType());
            data.setCheckInDate(request.getCheckInDate());
            data.setCheckOutDate(request.getCheckOutDate());
        } else if ("FLIGHT".equals(request.getBookingType())) {
            data.setFlightNumber(request.getFlightNumber());
            data.setAircraftName(request.getAircraftName());
            data.setDepartureTime(request.getDepartureTime());
            data.setDepartureAirport(request.getDepartureAirport());
            data.setArrivalAirport(request.getArrivalAirport());
        } else if ("TAXI".equals(request.getBookingType())) {
            data.setTaxiNumber(request.getTaxiNumber());
            data.setPickupTime(request.getPickupTime());
            data.setPickupLocation(request.getPickupLocation());
            data.setDestinationLocation(request.getDestinationLocation());
        }
        
        return data;
    }
    
    private String createBookingSubject(BookingNotificationRequest request) {
        String baseSubject = "Booking Confirmation - ";
        
        switch (request.getBookingType()) {
            case "HOTEL":
                return baseSubject + "Hotel " + request.getHotelName();
            case "FLIGHT":
                return baseSubject + "Flight " + request.getFlightNumber();
            case "TAXI":
                return baseSubject + "Taxi " + request.getTaxiNumber();
            default:
                return baseSubject + "Booking";
        }
    }
}


