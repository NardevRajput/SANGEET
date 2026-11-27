package com.sangeet.security;
import jakarta.servlet.*; import jakarta.servlet.http.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException; import java.util.List;
import com.sangeet.user.UserRepository;

/**
 * 1) CSRF defence: state-changing requests must carry the custom header X-Requested-With: SANGEET.
 *    Browsers cannot add custom headers cross-site without a CORS preflight, which only allow-listed origins pass.
 *    Combined with a SameSite cookie this replaces token-based CSRF for this JSON API.
 * 2) Authenticates from the HttpOnly JWT cookie.
 */
public class AuthFilter extends OncePerRequestFilter {
  public static final String COOKIE = "sangeet_token";
  private final JwtService jwt;
  private final UserRepository users;
  public AuthFilter(JwtService jwt, UserRepository users) {
    this.jwt = jwt;
    this.users = users;
  }
  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
      FilterChain chain) throws ServletException, IOException {
    // The API is stateless; never allow an authentication from a previous dispatch
    // to leak into this request.
    SecurityContextHolder.clearContext();

    String m = req.getMethod();
    boolean safe = m.equals("GET") || m.equals("HEAD") || m.equals("OPTIONS");
    if (!safe && !"SANGEET".equals(req.getHeader("X-Requested-With"))) {
      res.setStatus(403); res.setContentType("application/json"); res.getWriter().write("{\"message\":\"Missing CSRF protection header.\"}"); return;
    }
    if (req.getCookies() != null) {
      for (Cookie cookie : req.getCookies()) {
        if (!COOKIE.equals(cookie.getName())) continue;
        jwt.parse(cookie.getValue()).ifPresent(principal ->
            users.findById(principal.userId())
                .filter(user -> user.getTokenVersion() == principal.tokenVersion())
                .ifPresent(user -> SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(user.getId(), null, List.of()))));
      }
    }
    chain.doFilter(req, res);
  }
}
