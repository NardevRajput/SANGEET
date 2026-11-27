package com.sangeet;

import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.mockito.ArgumentCaptor;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProfileIntegrationTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    JavaMailSender mailSender;

    MockHttpServletRequestBuilder j(
            MockHttpServletRequestBuilder builder,
            String body) {

        return builder
                .header("X-Requested-With", "SANGEET")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    String email() {
        return UUID.randomUUID() + "@example.com";
    }

    String displayName() {
        return "User-" + UUID.randomUUID();
    }

    Cookie register(String email) throws Exception {
        String name = displayName();
        String body = """
            {
              "displayName": "%s",
              "email": "%s",
              "password": "password123"
            }
            """.formatted(name, email);

        clearInvocations(mailSender);
        mvc.perform(j(post("/api/auth/register/request-otp"), body))
                .andExpect(status().isOk());

        ArgumentCaptor<SimpleMailMessage> captor =
                ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, atLeastOnce()).send(captor.capture());
        String mailBody = captor.getValue().getText();
        Matcher matcher = Pattern.compile("(?<!\\d)(\\d{6})(?!\\d)")
                .matcher(mailBody == null ? "" : mailBody);
        if (!matcher.find()) {
            throw new AssertionError("OTP was not included in the mocked email.");
        }

        mvc.perform(j(post("/api/auth/register/verify-otp"), """
            {"email":"%s","code":"%s"}
            """.formatted(email, matcher.group(1))))
                .andExpect(status().isOk());

        return mvc.perform(j(post("/api/auth/login"), """
            {"email":"%s","password":"password123"}
            """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getCookie("sangeet_token");
    }

    @Test
    void defaultsThenUpdate() throws Exception {

        String e = email();
        Cookie cookie = register(e);

        mvc.perform(get("/api/users/me").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preferences.defaultVolume").value(0.8));

        mvc.perform(
                j(put("/api/users/me").cookie(cookie), """
                    {
                      "displayName": "New Name",
                      "defaultVolume": 0.3,
                      "shuffleDefault": true,
                      "email": "hacker@x.com",
                      "role": "ADMIN"
                    }
                    """)
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.displayName").value("New Name"))
        .andExpect(jsonPath("$.email").value(e))
        .andExpect(jsonPath("$.preferences.shuffleDefault").value(true));

        mvc.perform(get("/api/users/me").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preferences.defaultVolume").value(0.3));
    }

    @Test
    void invalidDataIs400() throws Exception {

        Cookie cookie = register(email());

        mvc.perform(
                j(put("/api/users/me").cookie(cookie), """
                    {
                      "displayName": "",
                      "defaultVolume": 0.5,
                      "shuffleDefault": false
                    }
                    """)
        )
        .andExpect(status().isBadRequest());

        mvc.perform(
                j(put("/api/users/me").cookie(cookie), """
                    {
                      "displayName": "A",
                      "defaultVolume": 7,
                      "shuffleDefault": false
                    }
                    """)
        )
        .andExpect(status().isBadRequest());
    }

    @Test
    void needsLoginAndOnlyTouchesOwnData() throws Exception {

        mvc.perform(
                j(put("/api/users/me"), """
                    {
                      "displayName": "A",
                      "defaultVolume": 0.5,
                      "shuffleDefault": false
                    }
                    """)
        )
        .andExpect(status().isUnauthorized());

        Cookie a = register(email());
        Cookie b = register(email());

        mvc.perform(
                j(put("/api/users/me").cookie(a), """
                    {
                      "displayName": "Alice",
                      "defaultVolume": 0.1,
                      "shuffleDefault": true
                    }
                    """)
        )
        .andExpect(status().isOk());

        mvc.perform(get("/api/users/me").cookie(b))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preferences.defaultVolume").value(0.8));
    }
}