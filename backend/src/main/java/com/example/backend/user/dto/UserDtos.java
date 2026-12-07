package com.example.backend.user.dto;

import com.example.backend.user.entity.User;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public class UserDtos {

    private UserDtos() {}

    public record SignupOAuthRequest(
            @NotBlank String loginType,
            @NotBlank @Email String email,
            @NotBlank String name,
            String image,
            String providerAccountId,
            Map<String, String> extra
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 4) String password
    ) {}

    public record LoginWithRequest(
            @NotBlank String providerAccountId
    ) {}

    public record CreateUserRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 4) String password,
            @NotBlank String name,
            String phone,
            String address,
            String image,
            Map<String, String> extra
    ) {}

    public record TokenResponse(
            String accessToken,
            String refreshToken
    ) {}

    public record UserResponse(
            @JsonProperty("_id") Long id,
            String email,
            String name,
            String type,
            String phone,
            String address,
            String createdAt,
            String updatedAt
    ) {
        public static UserResponse from(User user) {
            return new UserResponse(
                    user.getId(),
                    user.getEmail(),
                    user.getName(),
                    user.getType(),
                    user.getPhone(),
                    user.getAddress(),
                    toStringOrNull(user.getCreatedAt()),
                    toStringOrNull(user.getUpdatedAt())
            );
        }
    }

    public record UserDetailResponse(
            @JsonProperty("_id") Long id,
            String email,
            String name,
            String type,
            String phone,
            String address,
            String image,
            @JsonInclude(JsonInclude.Include.NON_NULL) Map<String, String> extra,
            String createdAt,
            String updatedAt
    ) {
        public static UserDetailResponse from(User user) {
            return new UserDetailResponse(
                    user.getId(),
                    user.getEmail(),
                    user.getName(),
                    user.getType(),
                    user.getPhone(),
                    user.getAddress(),
                    user.getImage(),
                    emptyToNull(user.getExtra()),
                    toStringOrNull(user.getCreatedAt()),
                    toStringOrNull(user.getUpdatedAt())
            );
        }
    }

    public record LoginUserResponse(
            @JsonProperty("_id") Long id,
            String email,
            String name,
            String type,
            String loginType,
            String phone,
            String address,
            String createdAt,
            String updatedAt,
            int notifications,
            TokenResponse token
    ) {
        public static LoginUserResponse from(User user, TokenResponse token) {
            return new LoginUserResponse(
                    user.getId(),
                    user.getEmail(),
                    user.getName(),
                    user.getType(),
                    user.getLoginType(),
                    user.getPhone(),
                    user.getAddress(),
                    toStringOrNull(user.getCreatedAt()),
                    toStringOrNull(user.getUpdatedAt()),
                    user.getNotifications(),
                    token
            );
        }
    }

    public record LoginWithUserResponse(
            @JsonProperty("_id") Long id,
            String type,
            String loginType,
            String name,
            String email,
            String image,
            @JsonInclude(JsonInclude.Include.NON_NULL) Map<String, String> extra,
            String createdAt,
            String updatedAt,
            int notifications,
            TokenResponse token
    ) {
        public static LoginWithUserResponse from(User user, TokenResponse token) {
            return new LoginWithUserResponse(
                    user.getId(),
                    user.getType(),
                    user.getLoginType(),
                    user.getName(),
                    user.getEmail(),
                    user.getImage(),
                    emptyToNull(user.getExtra()),
                    toStringOrNull(user.getCreatedAt()),
                    toStringOrNull(user.getUpdatedAt()),
                    user.getNotifications(),
                    token
            );
        }
    }

    public record ApiItemResponse<T>(
            int ok,
            T item
    ) {
        public static <T> ApiItemResponse<T> ok(T item) {
            return new ApiItemResponse<>(1, item);
        }
    }

    public record PaginationResponse(
            int page,
            int limit,
            long total,
            int totalPages
    ) {}

    public record ApiListResponse<T>(
            int ok,
            List<T> item,
            PaginationResponse pagination
    ) {}

    public record NameCheckResponse(Map<String, String> result) {}

    private static String toStringOrNull(Instant instant) {
        return instant == null ? null : instant.toString();
    }

    private static Map<String, String> emptyToNull(Map<String, String> map) {
        return (map == null || map.isEmpty()) ? null : map;
    }
}
