package com.booking.user_service.config;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;

import java.util.Arrays;
import java.util.List;

@Configuration
public class CookieConfig {

    @Value("${app.cookie.domain:localhost}")
    private String cookieDomain;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:lax}")
    private String cookieSameSite;

    @Value("${jwt.refresh-token-expiration:604800000}")
    private long refreshTokenExpiration;

    @Bean
    public CookieService cookieService() {
        return new CookieService(
            refreshTokenExpiration,
            cookieDomain,
            cookieSecure,
            cookieSameSite
        );
    }

    public static class CookieService {
        private final long maxAge;
        private final String domain;
        private final boolean secure;
        private final String sameSite;

        private static final List<String> LEGACY_BROWSERS = Arrays.asList(
            "MSIE", "Trident", "Edge/12", "Edge/13", "Edge/14", "Edge/15", "Edge/16", "Edge/17"
        );

        public CookieService(long maxAge, String domain, boolean secure, String sameSite) {
            this.maxAge = maxAge;
            this.domain = domain;
            this.secure = secure;
            this.sameSite = sameSite;
        }

        public void setRefreshTokenCookie(HttpServletResponse response, String refreshToken) {
            Cookie cookie = new Cookie("refreshToken", refreshToken);
            cookie.setHttpOnly(true);
            cookie.setSecure(secure);
            cookie.setDomain(domain);
            cookie.setPath("/");
            cookie.setMaxAge((int) (maxAge / 1000));

            String cookieValue = String.format("%s=%s; HttpOnly; Max-Age=%d; Path=/; Domain=%s%s%s",
                cookie.getName(),
                cookie.getValue(),
                cookie.getMaxAge(),
                cookie.getDomain(),
                cookie.getSecure() ? "; Secure" : "",
                "; SameSite=" + sameSite
            );

            response.addHeader(HttpHeaders.SET_COOKIE, cookieValue);
        }

        public String getRefreshTokenFromCookie(HttpServletRequest request) {
            Cookie[] cookies = request.getCookies();
            if (cookies != null) {
                for (Cookie cookie : cookies) {
                    if ("refreshToken".equals(cookie.getName())) {
                        return cookie.getValue();
                    }
                }
            }
            return null;
        }

        public void clearRefreshTokenCookie(HttpServletResponse response) {
            Cookie cookie = new Cookie("refreshToken", "");
            cookie.setHttpOnly(true);
            cookie.setSecure(secure);
            cookie.setDomain(domain);
            cookie.setPath("/");
            cookie.setMaxAge(0);

            String cookieValue = String.format("%s=; HttpOnly; Max-Age=0; Path=/; Domain=%s%s%s",
                cookie.getName(),
                cookie.getDomain(),
                cookie.getSecure() ? "; Secure" : "",
                "; SameSite=" + sameSite
            );

            response.addHeader(HttpHeaders.SET_COOKIE, cookieValue);
        }

        public boolean supportsSameSite(HttpServletRequest request) {
            String userAgent = request.getHeader("User-Agent");
            if (userAgent == null) {
                return true;
            }

            return LEGACY_BROWSERS.stream()
                .noneMatch(userAgent::contains);
        }
    }
}
