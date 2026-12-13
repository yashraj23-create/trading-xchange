package com.example.demo.GlobalExeption;

import com.example.demo.dto.ExceptionDto;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

@ControllerAdvice
@Slf4j
public class ExceptionHandler {

    @org.springframework.web.bind.annotation.ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ExceptionDto> handleResponseStatus(ResponseStatusException exception) {
        ExceptionDto error = new ExceptionDto();
        error.setErrorMessage(exception.getReason());
        return ResponseEntity.status(exception.getStatusCode()).body(error);
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ExceptionDto> handleValidation(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + " " + error.getDefaultMessage())
                .findFirst().orElse("Invalid request body");
        return handleResponseStatus(new ResponseStatusException(HttpStatus.BAD_REQUEST, message));
    }

    @org.springframework.web.bind.annotation.ExceptionHandler({
            HttpMessageNotReadableException.class, MissingRequestHeaderException.class,
            MethodArgumentTypeMismatchException.class
    })
    public ResponseEntity<ExceptionDto> handleInvalidRequest(Exception exception) {
        String message = switch (exception) {
            case MissingRequestHeaderException missing -> "Missing header " + missing.getHeaderName();
            case MethodArgumentTypeMismatchException mismatch -> "Invalid value for " + mismatch.getName();
            default -> "Invalid request body";
        };
        return handleResponseStatus(new ResponseStatusException(HttpStatus.BAD_REQUEST, message));
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(Exception.class)
    public ResponseEntity<?> HandlingOtherExceptions(Exception ex, HttpServletRequest request){
        ExceptionDto exceptionDTO = new ExceptionDto();
        if ("POST".equals(request.getMethod()) && "/api/orders".equals(request.getServletPath())) {
            log.error("Order submission failed", ex);
            exceptionDTO.setErrorMessage("Order submission failed");
            return ResponseEntity.internalServerError().body(exceptionDTO);
        }
        if ("POST".equals(request.getMethod()) && "/wallet/deposit".equals(request.getServletPath())) {
            log.error("Wallet deposit failed", ex);
            exceptionDTO.setErrorMessage("Wallet deposit could not be confirmed");
            return ResponseEntity.internalServerError().body(exceptionDTO);
        }
        exceptionDTO.setErrorMessage(ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_ACCEPTABLE).body(exceptionDTO);
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<String> handleMissingParam(MissingServletRequestParameterException ex,
                                                     HttpServletRequest request) {
        System.out.println("Missing request param caught!");
        System.out.println("Request URI: " + request.getRequestURI());
        System.out.println("Full Query String: " + request.getQueryString());
        System.out.println("HTTP Method: " + request.getMethod());
        System.out.println("Missing Param Name: " + ex.getParameterName());
        System.out.println("------------------------------------");

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body("Missing parameter: " + ex.getParameterName());
    }

}
