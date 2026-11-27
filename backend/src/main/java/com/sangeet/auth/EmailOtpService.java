
package com.sangeet.auth;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sangeet.common.ApiException;
import com.sangeet.user.User;
import com.sangeet.user.UserRepository;

@Service
public class EmailOtpService {

    private static final Logger log =
            LoggerFactory.getLogger(EmailOtpService.class);

    private static final SecureRandom RANDOM = new SecureRandom();

    private static final int OTP_TTL_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;

    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JavaMailSender mail;
    private final String from;

    public EmailOtpService(
            JdbcTemplate jdbc,
            UserRepository users,
            PasswordEncoder encoder,
            JavaMailSender mail,
            @Value("${sangeet.mail.from}") String from
    ) {
        this.jdbc = jdbc;
        this.users = users;
        this.encoder = encoder;
        this.mail = mail;
        this.from = from;
    }

    // ================= REGISTRATION OTP =================

    @Transactional
    public void requestRegistration(
            String displayName,
            String email,
            String password
    ) {
        String cleanEmail = normalize(email);
        String cleanName = displayName == null
                ? ""
                : displayName.trim();

        if (cleanName.isBlank() || cleanName.length() > 80) {
            throw new ApiException(
                    400,
                    "Enter a username up to 80 characters."
            );
        }

        if (password == null
                || password.length() < 8
                || password.getBytes(
                        java.nio.charset.StandardCharsets.UTF_8
                ).length > 72) {

            throw new ApiException(
                    400,
                    "Password must be at least 8 characters and no more than 72 UTF-8 bytes."
            );
        }

        if (users.existsByEmail(cleanEmail)) {
            throw new ApiException(
                    409,
                    "An account with this email already exists."
            );
        }

        if (users.existsByDisplayNameIgnoreCase(cleanName)) {
            throw new ApiException(
                    409,
                    "An account with this username already exists."
            );
        }

        enforceResendDelay(
                "email_verification_tokens",
                cleanEmail
        );

        String otp = newOtp();

        jdbc.update(
                "DELETE FROM email_verification_tokens WHERE email=?",
                cleanEmail
        );

        jdbc.update("""
                INSERT INTO email_verification_tokens
                (email, display_name, password_hash, otp_hash,
                 expires_at, last_sent_at, attempts, created_at)
                VALUES (?, ?, ?, ?, ?, ?, 0, ?)
                """,
                cleanEmail,
                cleanName,
                encoder.encode(password),
                encoder.encode(otp),
                Timestamp.from(
                        Instant.now().plusSeconds(
                                OTP_TTL_MINUTES * 60L
                        )
                ),
                Timestamp.from(Instant.now()),
                Timestamp.from(Instant.now())
        );

        send(
                cleanEmail,
                "Verify your SANGEET email",
                "Your SANGEET verification code is "
                        + otp
                        + ". It expires in 10 minutes. "
                        + "If you did not request this, ignore this email."
        );
    }

    // ================= VERIFY REGISTRATION =================

    @Transactional(noRollbackFor = ApiException.class)
    public User verifyRegistration(
            String email,
            String code
    ) {
        String cleanEmail = normalize(email);

        Map<String, Object> row = findToken(
                "email_verification_tokens",
                cleanEmail
        );

        validateCode(row, code);

        if (users.existsByEmail(cleanEmail)) {
            throw new ApiException(
                    409,
                    "An account with this email already exists."
            );
        }

        String name = (String) row.get("display_name");

        if (users.existsByDisplayNameIgnoreCase(name)) {
            throw new ApiException(
                    409,
                    "This username is already in use. Request a new code with another username."
            );
        }

        User user = users.save(
                new User(
                        cleanEmail,
                        name,
                        (String) row.get("password_hash")
                )
        );

        jdbc.update(
                "DELETE FROM email_verification_tokens WHERE email=?",
                cleanEmail
        );

        return user;
    }

    // ================= FORGOT PASSWORD =================

    @Transactional
    public void requestPasswordReset(String email) {

        String cleanEmail = normalize(email);

        // Same response for existing and non-existing accounts.
        if (!users.existsByEmail(cleanEmail)) {
            return;
        }

        enforceResendDelay(
                "password_reset_tokens",
                cleanEmail
        );

        String otp = newOtp();

        jdbc.update(
                "DELETE FROM password_reset_tokens WHERE email=?",
                cleanEmail
        );

        jdbc.update("""
                INSERT INTO password_reset_tokens
                (email, otp_hash, expires_at, last_sent_at,
                 attempts, created_at)
                VALUES (?, ?, ?, ?, 0, ?)
                """,
                cleanEmail,
                encoder.encode(otp),
                Timestamp.from(
                        Instant.now().plusSeconds(
                                OTP_TTL_MINUTES * 60L
                        )
                ),
                Timestamp.from(Instant.now()),
                Timestamp.from(Instant.now())
        );

        send(
                cleanEmail,
                "Reset your SANGEET password",
                "Your SANGEET password reset code is "
                        + otp
                        + ". It expires in 10 minutes. "
                        + "If you did not request this, ignore this email."
        );
    }

    // ================= RESET PASSWORD =================

    @Transactional(noRollbackFor = ApiException.class)
    public void resetPassword(
            String email,
            String code,
            String newPassword
    ) {
        if (newPassword == null
                || newPassword.length() < 8
                || newPassword.getBytes(
                        java.nio.charset.StandardCharsets.UTF_8
                ).length > 72) {

            throw new ApiException(
                    400,
                    "Password must be at least 8 characters and no more than 72 UTF-8 bytes."
            );
        }

        String cleanEmail = normalize(email);

        Map<String, Object> row = findToken(
                "password_reset_tokens",
                cleanEmail
        );

        validateCode(row, code);

        User user = users.findByEmail(cleanEmail)
                .orElseThrow(() ->
                        new ApiException(
                                400,
                                "Invalid or expired verification code."
                        )
                );

        user.setPasswordHash(
                encoder.encode(newPassword)
        );

        user.incrementTokenVersion();

        users.save(user);

        // Preserve resend cooldown after successful reset.
        jdbc.update(
                "UPDATE password_reset_tokens SET attempts=? WHERE email=?",
                MAX_ATTEMPTS,
                cleanEmail
        );
    }

    // ================= TOKEN FETCH =================

    private Map<String, Object> findToken(
            String table,
            String email
    ) {
        try {
            return jdbc.queryForMap(
                    "SELECT * FROM " + table
                            + " WHERE email=? FOR UPDATE",
                    email
            );

        } catch (EmptyResultDataAccessException ex) {

            throw new ApiException(
                    400,
                    "Invalid or expired verification code."
            );
        }
    }

    // ================= OTP VALIDATION =================

    private void validateCode(
            Map<String, Object> row,
            String code
    ) {
        Timestamp expiry =
                (Timestamp) row.get("expires_at");

        int attempts =
                ((Number) row.get("attempts")).intValue();

        if (attempts >= MAX_ATTEMPTS
                || expiry.toInstant().isBefore(Instant.now())) {

            throw new ApiException(
                    400,
                    "Invalid or expired verification code. Request a new code."
            );
        }

        if (code == null
                || !encoder.matches(
                        code.trim(),
                        (String) row.get("otp_hash")
                )) {

            String table = row.containsKey("display_name")
                    ? "email_verification_tokens"
                    : "password_reset_tokens";

            jdbc.update(
                    "UPDATE " + table
                            + " SET attempts=attempts+1 WHERE email=?",
                    row.get("email")
            );

            throw new ApiException(
                    400,
                    "Incorrect verification code."
            );
        }
    }

    // ================= RESEND COOLDOWN =================

    private void enforceResendDelay(
            String table,
            String email
    ) {
        var rows = jdbc.query(
                "SELECT last_sent_at FROM " + table
                        + " WHERE email=?",
                (rs, n) ->
                        rs.getTimestamp(1).toInstant(),
                email
        );

        if (!rows.isEmpty()
                && rows.get(0).isAfter(
                        Instant.now().minusSeconds(60)
                )) {

            throw new ApiException(
                    429,
                    "Please wait 60 seconds before requesting another code."
            );
        }
    }

    // ================= EMAIL SENDING =================

    private void send(
            String to,
            String subject,
            String body
    ) {
        try {
            // Use MimeMessage so the recipient sees "SANGEET" as
            // the sender display name instead of the Gmail account name.
            var mimeMessage = mail.createMimeMessage();

            MimeMessageHelper helper = new MimeMessageHelper(
                    mimeMessage,
                    false,
                    java.nio.charset.StandardCharsets.UTF_8.name()
            );

            helper.setFrom(from, "SANGEET");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(body, false);

            mail.send(mimeMessage);

            log.info(
                    "SANGEET email sent successfully to {}",
                    to
            );

        } catch (MailAuthenticationException ex) {

            log.error(
                    "SANGEET SMTP authentication failed. Check MAIL_USERNAME and MAIL_PASSWORD.",
                    ex
            );

            throw new ApiException(
                    503,
                    "Email authentication failed. Check Gmail SMTP credentials."
            );

        } catch (MailSendException ex) {

            log.error(
                    "SANGEET SMTP could not send the email to {}",
                    to,
                    ex
            );

            throw new ApiException(
                    503,
                    "Email could not be delivered. Check SMTP configuration."
            );

        } catch (MailException ex) {

            log.error(
                    "SANGEET mail service error: {}",
                    ex.getMessage(),
                    ex
            );

            throw new ApiException(
                    503,
                    "Email service unavailable. Check SMTP configuration."
            );

        } catch (Exception ex) {

            log.error(
                    "Unexpected SANGEET email error: {}",
                    ex.getMessage(),
                    ex
            );

            throw new ApiException(
                    503,
                    "Unexpected email delivery error."
            );
        }
    }

    // ================= EMAIL NORMALIZATION =================

    private static String normalize(String email) {

        if (email == null
                || !email.matches("(?i)^\\S+@\\S+\\.\\S+$")) {

            throw new ApiException(
                    400,
                    "Enter a valid email address."
            );
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    // ================= OTP GENERATION =================

    private static String newOtp() {

        return String.format(
                "%06d",
                RANDOM.nextInt(1_000_000)
        );
    }
}
