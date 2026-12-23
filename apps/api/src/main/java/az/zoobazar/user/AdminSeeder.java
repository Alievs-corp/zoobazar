package az.zoobazar.user;

import az.zoobazar.auth.PhoneNumbers;
import az.zoobazar.config.AppProperties;
import az.zoobazar.security.Role;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(1)
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository users;
    private final AppProperties properties;

    public AdminSeeder(UserRepository users, AppProperties properties) {
        this.users = users;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String rawPhone = properties.admin().phone();
        if (rawPhone == null || rawPhone.isBlank()) {
            return;
        }
        String phone = PhoneNumbers.normalize(rawPhone);
        if (users.existsByPhone(phone)) {
            return;
        }
        User admin = new User();
        admin.setPhone(phone);
        admin.setName(properties.admin().name() == null ? "Administrator" : properties.admin().name());
        admin.setRole(Role.ADMIN);
        users.save(admin);
        log.info("Seeded admin account for the configured phone");
    }
}
