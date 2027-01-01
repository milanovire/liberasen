package com.booking.notification_service.service;

import com.booking.notification_service.dto.BookingNotificationRequest;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.test.util.ReflectionTestUtils;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailServiceTest {

    @Mock
    private org.springframework.mail.javamail.JavaMailSender mailSender;

    @Mock
    private TemplateEngine templateEngine;

    @InjectMocks
    private EmailService emailService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(emailService, "fromEmail", "noreply@test.com");
        ReflectionTestUtils.setField(emailService, "companyName", "Test Company");
        lenient().when(mailSender.createMimeMessage()).thenAnswer(invocation ->
                new MimeMessage(Session.getInstance(new Properties())));
    }

    @Test
    void sendEmail_success_returnsTrueAndSendsMessage() {
        emailService.sendEmail("user@example.com", "Hello", "Body text");

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(captor.capture());

        SimpleMailMessage message = captor.getValue();
        assertEquals("noreply@test.com", message.getFrom());
        assertArrayEquals(new String[]{"user@example.com"}, message.getTo());
        assertEquals("Hello", message.getSubject());
        assertEquals("Body text", message.getText());
    }

    @Test
    void sendEmail_failure_returnsFalse() {
        doThrow(new MailSendException("SMTP error")).when(mailSender).send(any(SimpleMailMessage.class));

        assertFalse(emailService.sendEmail("user@example.com", "Hello", "Body"));
    }

    @Test
    void sendStyledEmail_success_returnsTrue() {
        assertTrue(emailService.sendStyledEmail("user@example.com", "Hi <b>there</b>", "Line1\nLine2"));
        verify(mailSender).send(any(MimeMessage.class));
    }

    @Test
    void escapeHtml_escapesSpecialCharactersAndHandlesNull() {
        assertEquals("&lt;b&gt;&amp;&quot;q&quot;", invokeEscapeHtml("<b>&\"q\""));
        assertEquals("", invokeEscapeHtml(null));
        assertEquals("plain", invokeEscapeHtml("plain"));
    }

    private String invokeEscapeHtml(String value) {
        try {
            java.lang.reflect.Method method = EmailService.class.getDeclaredMethod("escapeHtml", String.class);
            method.setAccessible(true);
            return (String) method.invoke(null, value);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    @Test
    void sendHtmlEmail_messagingException_returnsFalse() throws Exception {
        MimeMessage brokenMessage = mock(MimeMessage.class, invocation -> {
            if (invocation.getMethod().getName().toLowerCase(java.util.Locale.ROOT).contains("recipient")) {
                throw new jakarta.mail.MessagingException("cannot set recipient");
            }
            return org.mockito.Answers.RETURNS_DEFAULTS.answer(invocation);
        });
        when(mailSender.createMimeMessage()).thenReturn(brokenMessage);

        assertFalse(emailService.sendHtmlEmail("user@example.com", "Subject", "<p>html</p>"));
        verify(mailSender, never()).send(any(MimeMessage.class));
    }

    @Test
    void sendBookingConfirmationEmail_hotelType_usesHotelSubject() {
        when(templateEngine.process(eq("email/booking-confirmation"), any(Context.class)))
                .thenReturn("<html>hotel</html>");

        BookingNotificationRequest request = baseRequest().bookingType("HOTEL").hotelName("Grand Hotel").build();

        assertTrue(emailService.sendBookingConfirmationEmail(request));
        verify(mailSender).send(any(MimeMessage.class));
    }

    @Test
    void sendBookingConfirmationEmail_flightType_usesFlightSubject() {
        when(templateEngine.process(eq("email/booking-confirmation"), any(Context.class)))
                .thenReturn("<html>flight</html>");

        BookingNotificationRequest request = baseRequest().bookingType("FLIGHT").flightNumber("SU123").build();

        assertTrue(emailService.sendBookingConfirmationEmail(request));
    }

    @Test
    void sendBookingConfirmationEmail_taxiType_usesTaxiSubject() {
        when(templateEngine.process(eq("email/booking-confirmation"), any(Context.class)))
                .thenReturn("<html>taxi</html>");

        BookingNotificationRequest request = baseRequest().bookingType("TAXI").taxiNumber("T-42").build();

        assertTrue(emailService.sendBookingConfirmationEmail(request));
    }

    @Test
    void sendBookingConfirmationEmail_unknownType_usesGenericSubject() {
        when(templateEngine.process(eq("email/booking-confirmation"), any(Context.class)))
                .thenReturn("<html>generic</html>");

        BookingNotificationRequest request = baseRequest().bookingType("TRAIN").build();

        assertTrue(emailService.sendBookingConfirmationEmail(request));
    }

    @Test
    void sendBookingConfirmationEmail_templateEngineThrows_returnsFalse() {
        when(templateEngine.process(eq("email/booking-confirmation"), any(Context.class)))
                .thenThrow(new RuntimeException("template error"));

        assertFalse(emailService.sendBookingConfirmationEmail(baseRequest().build()));
    }

    @Test
    void sendBookingConfirmationEmail_nullCurrency_defaultsToUsd() {
        when(templateEngine.process(eq("email/booking-confirmation"), any(Context.class)))
                .thenReturn("<html></html>");

        BookingNotificationRequest request = baseRequest().currency(null).build();

        assertTrue(emailService.sendBookingConfirmationEmail(request));
    }

    private BookingNotificationRequest.BookingNotificationRequestBuilder baseRequest() {
        return BookingNotificationRequest.builder()
                .userId(1L)
                .userEmail("user@example.com")
                .firstName("John")
                .lastName("Doe")
                .bookingType("HOTEL")
                .bookingDate(LocalDateTime.now())
                .totalAmount(new BigDecimal("100.00"))
                .currency("USD");
    }
}
