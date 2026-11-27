package com.sangeet.common;
import org.slf4j.Logger; import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.util.*;

/** All errors share the shape {"message": "...", "errors": {field: msg}?}. The frontend reads `message`. */
@RestControllerAdvice
public class GlobalExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);
  private static ResponseEntity<Map<String, Object>> body(int s, String m, Map<String, String> errs) {
    Map<String, Object> b = new LinkedHashMap<>(); b.put("message", m); if (errs != null) b.put("errors", errs);
    return ResponseEntity.status(s).body(b);
  }
  @ExceptionHandler(ApiException.class) ResponseEntity<Map<String, Object>> api(ApiException e) { return body(e.status(), e.getMessage(), null); }
  @ExceptionHandler(MethodArgumentNotValidException.class) ResponseEntity<Map<String, Object>> invalid(MethodArgumentNotValidException e) {
    Map<String, String> errs = new LinkedHashMap<>(); e.getBindingResult().getFieldErrors().forEach(f -> errs.putIfAbsent(f.getField(), f.getDefaultMessage()));
    return body(400, errs.values().stream().findFirst().orElse("Invalid request."), errs);
  }
  @ExceptionHandler(HttpMessageNotReadableException.class) ResponseEntity<Map<String, Object>> unreadable(HttpMessageNotReadableException e) { return body(400, "Malformed request body.", null); }
  @ExceptionHandler(DataIntegrityViolationException.class) ResponseEntity<Map<String, Object>> conflict(DataIntegrityViolationException e) { return body(409, "That item already exists or is invalid.", null); }
  @ExceptionHandler(jakarta.servlet.ServletException.class) ResponseEntity<Map<String, Object>> servlet(jakarta.servlet.ServletException e) {
    int st = e instanceof org.springframework.web.ErrorResponse er ? er.getStatusCode().value() : 400;
    return body(st, st == 404 ? "Not found." : st == 405 ? "Method not allowed." : "Bad request.", null);
  }
  @ExceptionHandler(org.springframework.beans.TypeMismatchException.class) ResponseEntity<Map<String, Object>> mismatch(org.springframework.beans.TypeMismatchException e) { return body(400, "Invalid request parameter.", null); }
  @ExceptionHandler(Exception.class) ResponseEntity<Map<String, Object>> other(Exception e) { log.error("Unhandled error", e); return body(500, "Unexpected server error.", null); }
}
