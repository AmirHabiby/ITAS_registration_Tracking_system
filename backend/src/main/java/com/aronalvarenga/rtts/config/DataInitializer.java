
package com.aronalvarenga.rtts.config;

import com.aronalvarenga.rtts.identity.domain.UserAccount;
import com.aronalvarenga.rtts.identity.domain.UserAccountRepository;
import com.aronalvarenga.rtts.identity.domain.UserRole;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seed(
        UserAccountRepository userAccountRepository,
        PasswordEncoder passwordEncoder
    ) {
        return args -> {
            if (userAccountRepository.findByUsername("admin").isEmpty()) {
                userAccountRepository.save(
                    new UserAccount(
                        "admin",
                        passwordEncoder.encode("admin123"),
                        UserRole.SYSTEM_ADMIN,
                        "System Admin"
                    )
                );
            }
        };
    }
}