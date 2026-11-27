package com.sangeet.user;
import org.springframework.data.jpa.repository.JpaRepository;
public interface PreferenceRepository extends JpaRepository<UserPreference, Long> {}
