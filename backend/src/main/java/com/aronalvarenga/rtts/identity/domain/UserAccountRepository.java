package com.aronalvarenga.rtts.identity.domain;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {
    Optional<UserAccount> findByUsername(String username);
    long countByRole(UserRole role);
    long countByRoleAndEnabledTrue(UserRole role);
}
