package com.example.demo.security;

import com.example.demo.service.UserAuthServices;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private UserAuthServices userAuthServices;
    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        System.out.println("🔥 JWT filter hit: " + request.getMethod() + " " + request.getRequestURI());

        final Logger logger = LoggerFactory.getLogger(JwtAuthFilter.class);

        logger.info("Request path: {}", request.getServletPath());

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }
        String path = request.getServletPath();
        if (path.equals("/auth/signup") || path.equals("/resend")) {
            filterChain.doFilter(request, response); // skip JWT
            return;
        }

        final String authHeader = request.getHeader("Authorization");
        String socketToken = null;
        if (JwtHandshakeInterceptor.PATH.equals(path) && "websocket".equalsIgnoreCase(request.getHeader("Upgrade"))) {
            socketToken = JwtHandshakeInterceptor.bearerProtocol(request);
        }
        String username = null;
        String jwtToken = null;
        Instant socketExpiry = null;

        if (socketToken != null || (authHeader != null && authHeader.startsWith("Bearer "))) {
            jwtToken = socketToken != null ? socketToken : authHeader.substring(7);
            try {
                username = jwtUtil.extractUsername(jwtToken);
                if (JwtHandshakeInterceptor.PATH.equals(path)) {
                    socketExpiry = jwtUtil.expiresAt(jwtToken);
                }
            } catch (JwtException | IllegalArgumentException e) {
                filterChain.doFilter(request, response);
                return;
            }
        }
        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            UserDetails userDetails;
            try {
                userDetails = userAuthServices.loadUserByUsername(username);
            } catch (UsernameNotFoundException e) {
                filterChain.doFilter(request, response);
                return;
            }

            if (jwtUtil.validateToken(jwtToken, userDetails.getUsername())) {
                UsernamePasswordAuthenticationToken authToken =
                        new UsernamePasswordAuthenticationToken(
                                userDetails, null, userDetails.getAuthorities());

                SecurityContextHolder.getContext().setAuthentication(authToken);
                if (socketExpiry != null) {
                    request.setAttribute(JwtHandshakeInterceptor.EXPIRES_AT, socketExpiry);
                }
            }
        }

        filterChain.doFilter(request, response);
        System.out.println("pass jwt to further request");
    }
}
