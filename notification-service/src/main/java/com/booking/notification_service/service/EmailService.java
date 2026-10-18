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

    public boolean sendHtmlEmail(String to, String subject, String htmlContent) {
        try {
            log.info("Sending HTML email to: {} with subject: {}", to, subject);
            
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            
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


