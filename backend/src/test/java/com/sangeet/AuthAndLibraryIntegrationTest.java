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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndLibraryIntegrationTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    JavaMailSender mailSender;

    static final String SONG = """
        {
          "id": "1",
          "provider": "audius",
          "title": "T",
          "artist": "A",
          "album": "B",
          "artworkUrl": "",
          "durationMs": 1000,
          "previewUrl": "https://x/p.m4a",
          "externalUrl": null
        }
        """;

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

    String requestOtpAndExtractCode(String body) throws Exception {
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
        return matcher.group(1);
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

        String code = requestOtpAndExtractCode(body);
        mvc.perform(j(post("/api/auth/register/verify-otp"), """
            {"email":"%s","code":"%s"}
            """.formatted(email, code)))
                .andExpect(status().isOk());

        return mvc.perform(j(post("/api/auth/login"), """
            {"email":"%s","password":"password123"}
            """.formatted(email)))
                .andExpect(status().isOk())
                .andExpect(cookie().httpOnly("sangeet_token", true))
                .andReturn()
                .getResponse()
                .getCookie("sangeet_token");
    }

    @Test
    void registerLoginAndMe() throws Exception {

        String e = email();
        Cookie cookie = register(e);

        mvc.perform(get("/api/auth/me").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(e));

        mvc.perform(
                j(post("/api/auth/login"), """
                    {
                      "email": "%s",
                      "password": "password123"
                    }
                    """.formatted(e))
        )
        .andExpect(status().isOk());
    }

    @Test
    void duplicateEmailIs409() throws Exception {

        String e = email();

        register(e);

        String body = """
            {
              "displayName": "%s",
              "email": "%s",
              "password": "password123"
            }
            """.formatted(displayName(), e);

        mvc.perform(j(post("/api/auth/register/request-otp"), body))
                .andExpect(status().isConflict());
    }

    @Test
    void wrongPasswordIs401() throws Exception {

        String e = email();

        register(e);

        mvc.perform(
                j(post("/api/auth/login"), """
                    {
                      "email": "%s",
                      "password": "nope-nope"
                    }
                    """.formatted(e))
        )
        .andExpect(status().isUnauthorized());
    }

    @Test
    void weakPasswordIs400() throws Exception {

        mvc.perform(
                j(post("/api/auth/register/request-otp"), """
                    {
                      "displayName": "Test",
                      "email": "%s",
                      "password": "short"
                    }
                    """.formatted(email()))
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void passwordResetInvalidatesExistingSessions() throws Exception {
        String email = email();
        Cookie oldSession = register(email);

        clearInvocations(mailSender);
        mvc.perform(j(post("/api/auth/password/forgot"), """
            {"email":"%s"}
            """.formatted(email)))
                .andExpect(status().isOk());

        ArgumentCaptor<SimpleMailMessage> captor =
                ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, atLeastOnce()).send(captor.capture());
        Matcher matcher = Pattern.compile("(?<!\\d)(\\d{6})(?!\\d)")
                .matcher(captor.getValue().getText());
        if (!matcher.find()) throw new AssertionError("Password reset OTP was not emailed.");

        mvc.perform(j(post("/api/auth/password/reset"), """
            {"email":"%s","code":"%s","newPassword":"newpassword123"}
            """.formatted(email, matcher.group(1))))
                .andExpect(status().isOk());

        mvc.perform(get("/api/auth/me").cookie(oldSession))
                .andExpect(status().isUnauthorized());

        Cookie newSession = mvc.perform(j(post("/api/auth/login"), """
            {"email":"%s","password":"newpassword123"}
            """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getCookie("sangeet_token");

        mvc.perform(get("/api/auth/me").cookie(newSession))
                .andExpect(status().isOk());
    }

    @Test
    void protectedEndpointNeedsLogin() throws Exception {

        mvc.perform(get("/api/favorites"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void stateChangeWithoutCsrfHeaderIs403() throws Exception {

        mvc.perform(
                post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}")
        )
        .andExpect(status().isForbidden());
    }

    @Test
    void favoritesPersistAndAreIsolated() throws Exception {

        Cookie a = register(email());
        Cookie b = register(email());

        mvc.perform(j(post("/api/favorites").cookie(a), SONG))
                .andExpect(status().isCreated());

        mvc.perform(j(post("/api/favorites").cookie(a), SONG))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/favorites").cookie(a))
                .andExpect(jsonPath("$.length()").value(1));

        mvc.perform(get("/api/favorites").cookie(b))
                .andExpect(jsonPath("$.length()").value(0));

        mvc.perform(
                delete("/api/favorites/audius/1")
                        .cookie(a)
                        .header("X-Requested-With", "SANGEET")
        )
        .andExpect(status().isNoContent());

        mvc.perform(get("/api/favorites").cookie(a))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void playlistCrudAndIsolation() throws Exception {

        Cookie a = register(email());
        Cookie b = register(email());

        String response = mvc.perform(
                j(post("/api/playlists").cookie(a), """
                    {"name":"Mine"}
                    """)
        )
        .andExpect(status().isCreated())
        .andReturn()
        .getResponse()
        .getContentAsString();

        String id = com.jayway.jsonpath.JsonPath.read(
                response, "$.id"
        );

        mvc.perform(
                j(post("/api/playlists/" + id + "/tracks").cookie(a), SONG)
        )
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.songs.length()").value(1));

        mvc.perform(get("/api/playlists").cookie(a))
                .andExpect(jsonPath("$[0].songs[0].title").value("T"));

        mvc.perform(get("/api/playlists").cookie(b))
                .andExpect(jsonPath("$.length()").value(0));

        mvc.perform(
                j(post("/api/playlists/" + id + "/tracks").cookie(b), SONG)
        )
        .andExpect(status().isNotFound());

        mvc.perform(
                delete("/api/playlists/" + id)
                        .cookie(b)
                        .header("X-Requested-With", "SANGEET")
        )
        .andExpect(status().isNotFound());

        mvc.perform(
                delete("/api/playlists/" + id)
                        .cookie(a)
                        .header("X-Requested-With", "SANGEET")
        )
        .andExpect(status().isNoContent());
    }

    @Test
    void historyUpsertsAndIsPerUser() throws Exception {

        Cookie a = register(email());
        Cookie b = register(email());

        mvc.perform(j(post("/api/history").cookie(a), SONG))
                .andExpect(status().isNoContent());

        mvc.perform(j(post("/api/history").cookie(a), SONG))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/history").cookie(a))
                .andExpect(jsonPath("$.length()").value(1));

        mvc.perform(get("/api/history").cookie(b))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void musicSearchRejectsBlankQuery() throws Exception {

        mvc.perform(get("/api/music/search").param("q", " "))
                .andExpect(status().isBadRequest());
    }
}