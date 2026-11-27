package com.sangeet.user;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, unique = true, length = 255)
  private String email;

  @Column(name = "display_name", nullable = false, length = 80)
  private String displayName;

  @Column(name = "password_hash", nullable = false, length = 100)
  private String passwordHash;

  @Column(name = "token_version", nullable = false)
  private long tokenVersion = 0L;

  @Column(name = "profile_image_url", length = 1000)
  private String profileImageUrl;

  @Lob
  @Column(name = "profile_image_data", columnDefinition = "MEDIUMTEXT")
  private String profileImageData;

  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;

  protected User() {
  }

  public User(
      String email,
      String displayName,
      String passwordHash) {
    this.email = email;
    this.displayName = displayName;
    this.passwordHash = passwordHash;
  }

  @PrePersist
  void prePersist() {
    Instant now = Instant.now();
    createdAt = now;
    updatedAt = now;
  }

  @PreUpdate
  void preUpdate() {
    updatedAt = Instant.now();
  }

  public Long getId() {
    return id;
  }

  public String getEmail() {
    return email;
  }

  public String getDisplayName() {
    return displayName;
  }

  public String getPasswordHash() {
    return passwordHash;
  }

  public long getTokenVersion() {
    return tokenVersion;
  }

  public void incrementTokenVersion() {
    tokenVersion++;
  }

  public String getProfileImageUrl() {
    return profileImageUrl;
  }

  public String getProfileImageData() {
    return profileImageData;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }

  public Instant getUpdatedAt() {
    return updatedAt;
  }

  public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

  public void setDisplayName(String displayName) {
    this.displayName = displayName;
  }

  public void setProfileImageUrl(String profileImageUrl) {
    this.profileImageUrl = profileImageUrl;
  }

  public void setProfileImageData(String profileImageData) {
    this.profileImageData = profileImageData;
  }
}