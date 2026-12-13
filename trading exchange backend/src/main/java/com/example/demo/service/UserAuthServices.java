package com.example.demo.service;

import com.example.demo.Repository.RoleRepo;
import com.example.demo.Repository.UserRepo;
import com.example.demo.dto.RegisterUserRequest;
import com.example.demo.entity.User;
import com.example.demo.security.UserPrinciple;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;

@Service
@RequiredArgsConstructor
public class UserAuthServices implements UserDetailsService {
    private final UserRepo userRepo;
    private final RoleRepo roleRepo;
    private final PasswordEncoder passwordEncoder;
    private final WalletService walletService;

    @Transactional
    public User register(RegisterUserRequest request) {
        String username = request.getUsername().strip();
        String email = request.getEmail().strip();
        if (username.length() < 3 || request.getPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Use at least three characters for the username and at most 72 UTF-8 bytes for the password");
        }
        // The standard account has ROLE_USER in UserPrinciple even on fresh databases without seeded roles.
        var role = roleRepo.findByName("ROLE_USER").orElse(null);
        User user = User.builder().username(username).email(email).role(role)
                .passwordHash(passwordEncoder.encode(request.getPassword())).build();
        try {
            userRepo.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            if (ex.getMostSpecificCause() instanceof SQLException sql && "23505".equals(sql.getSQLState())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Username or email is already registered");
            }
            throw ex;
        }
        walletService.createWallet(user);
        return user;
    }

    @Override
    public UserDetails loadUserByUsername(String email) {
        return userRepo.findByEmail(email).map(UserPrinciple::new)
                .orElseThrow(() -> new UsernameNotFoundException("Account not found"));
    }
}
