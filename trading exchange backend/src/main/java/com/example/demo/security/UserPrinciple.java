package com.example.demo.security;


import com.example.demo.entity.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public class UserPrinciple implements UserDetails {
    private final User user;
    public UserPrinciple(User user){
        this.user = user;
    }
    public User GetUser(){
        return user;
    }
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        var standard = new SimpleGrantedAuthority("ROLE_USER");
        return user.getRole() != null && "ROLE_ADMIN".equals(user.getRole().getName())
                ? List.of(standard, new SimpleGrantedAuthority("ROLE_ADMIN"))
                : List.of(standard);
    }

    @Override
    public String getPassword() {
        return user.getPasswordHash();
    }

    @Override
    public String getUsername() {
        return user.getEmail();
    }
}