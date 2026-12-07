package com.example.backend.user.service;

import com.example.backend.user.dto.UserDtos;
import com.example.backend.user.dto.UserDtos.ApiItemResponse;
import com.example.backend.user.dto.UserDtos.ApiListResponse;
import com.example.backend.user.dto.UserDtos.CreateUserRequest;
import com.example.backend.user.dto.UserDtos.LoginRequest;
import com.example.backend.user.dto.UserDtos.LoginUserResponse;
import com.example.backend.user.dto.UserDtos.LoginWithRequest;
import com.example.backend.user.dto.UserDtos.LoginWithUserResponse;
import com.example.backend.user.dto.UserDtos.PaginationResponse;
import com.example.backend.user.dto.UserDtos.SignupOAuthRequest;
import com.example.backend.user.dto.UserDtos.TokenResponse;
import com.example.backend.user.dto.UserDtos.UserDetailResponse;
import com.example.backend.user.dto.UserDtos.UserResponse;
import com.example.backend.user.entity.User;
import com.example.backend.user.repository.UserRepository;
import com.example.backend.user.security.JwtService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public ApiItemResponse<UserResponse> signupOAuth(SignupOAuthRequest request) {
        String providerAccountId = request.providerAccountId();
        if ((providerAccountId == null || providerAccountId.isBlank()) && request.extra() != null) {
            providerAccountId = request.extra().get("providerAccountId");
        }

        final String resolvedProviderAccountId = providerAccountId;
        User user = userRepository.findByEmail(request.email()).orElseGet(() -> userRepository.save(
                new User(
                        request.email(),
                        null,
                        request.name(),
                        "user",
                        request.loginType(),
                        null,
                        null,
                        request.image(),
                        request.extra(),
                        resolvedProviderAccountId
                )
        ));

        if (user.getLoginType() == null || user.getLoginType().isBlank()) {
            user.setLoginType(request.loginType());
        }
        if (request.name() != null && !request.name().isBlank()) {
            user.setName(request.name());
        }
        if (request.image() != null) {
            user.setImage(request.image());
        }
        if (request.extra() != null && !request.extra().isEmpty()) {
            user.setExtra(request.extra());
        }
        if (resolvedProviderAccountId != null && !resolvedProviderAccountId.isBlank()
                && (user.getProviderAccountId() == null || user.getProviderAccountId().isBlank())) {
            user.setProviderAccountId(resolvedProviderAccountId);
        }

        return ApiItemResponse.ok(UserResponse.from(user));
    }

    @Transactional
    public ApiItemResponse<LoginUserResponse> login(LoginRequest request, String expiresIn) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 올바르지 않습니다."));

        if (user.getPassword() == null || !passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 올바르지 않습니다.");
        }

        if (user.getLoginType() == null || user.getLoginType().isBlank()) {
            user.setLoginType("email");
        }

        TokenResponse token = createTokens(user, expiresIn);
        return ApiItemResponse.ok(LoginUserResponse.from(user, token));
    }

    @Transactional
    public LoginWithUserResponse loginWith(LoginWithRequest request) {
        User user = userRepository.findByProviderAccountId(request.providerAccountId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "등록되지 않은 소셜 계정입니다."));

        TokenResponse token = createTokens(user, null);
        return LoginWithUserResponse.from(user, token);
    }

    @Transactional
    public ApiItemResponse<UserResponse> createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 사용 중인 이메일입니다.");
        }

        User user = new User(
                request.email(),
                passwordEncoder.encode(request.password()),
                request.name(),
                "user",
                "email",
                request.phone(),
                request.address(),
                request.image(),
                request.extra(),
                null
        );
        User saved = userRepository.save(user);
        return ApiItemResponse.ok(UserResponse.from(saved));
    }

    @Transactional(readOnly = true)
    public ApiListResponse<UserDetailResponse> getUsers(
            Long id,
            String email,
            String name,
            String phone,
            String type,
            String address,
            String custom,
            Integer page,
            Integer limit,
            String sort
    ) {
        int safePage = page == null || page < 1 ? 1 : page;
        int safeLimit = limit == null || limit < 1 ? 20 : Math.min(limit, 100);
        Pageable pageable = PageRequest.of(safePage - 1, safeLimit, parseSort(sort));

        Specification<User> spec = Specification.where(equalsIfPresent("id", id))
                .and(containsIgnoreCaseIfPresent("email", email))
                .and(containsIgnoreCaseIfPresent("name", name))
                .and(containsIgnoreCaseIfPresent("phone", phone))
                .and(equalsStringIfPresent("type", type))
                .and(containsIgnoreCaseIfPresent("address", address))
                .and(customSpec(custom));

        Page<User> result = userRepository.findAll(spec, pageable);
        List<UserDetailResponse> items = result.getContent().stream().map(UserDetailResponse::from).toList();

        return new ApiListResponse<>(
                1,
                items,
                new PaginationResponse(safePage, safeLimit, result.getTotalElements(), result.getTotalPages())
        );
    }

    @Transactional(readOnly = true)
    public Map<String, String> checkName(String name, String email) {
        boolean exists = userRepository.existsByName(name);
        if (email != null && !email.isBlank()) {
            exists = userRepository.findByEmail(email).map(u -> u.getName().equals(name)).orElse(exists);
        }
        return exists
                ? Map.of("ok", "0", "message", "이미 사용 중인 이름입니다.", "name", name)
                : Map.of("ok", "1", "message", "사용 가능한 이름입니다.", "name", name);
    }

    @Transactional(readOnly = true)
    public Map<String, String> checkEmail(String email) {
        boolean exists = userRepository.existsByEmail(email);
        return exists
                ? Map.of("ok", "0", "message", "이미 사용 중인 이메일입니다.", "email", email)
                : Map.of("ok", "1", "message", "사용 가능한 이메일입니다.", "email", email);
    }

    private TokenResponse createTokens(User user, String expiresIn) {
        // expiresIn is accepted for API compatibility; token TTL is configured by app.jwt.* settings.
        return new TokenResponse(
                jwtService.createAccessToken(user.getId(), user.getEmail()),
                jwtService.createRefreshToken(user.getId(), user.getEmail())
        );
    }

    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Direction.DESC, "id");
        }

        String[] parts = sort.split(",");
        String property = mapSortProperty(parts[0].trim());
        Sort.Direction direction = parts.length > 1
                ? Sort.Direction.fromOptionalString(parts[1].trim()).orElse(Sort.Direction.DESC)
                : Sort.Direction.DESC;
        return Sort.by(direction, property);
    }

    private String mapSortProperty(String property) {
        return switch (property) {
            case "_id" -> "id";
            case "createdAt" -> "createdAt";
            case "updatedAt" -> "updatedAt";
            case "email" -> "email";
            case "name" -> "name";
            case "type" -> "type";
            default -> "id";
        };
    }

    private Specification<User> equalsIfPresent(String field, Long value) {
        return (root, query, cb) -> value == null ? null : cb.equal(root.get(field), value);
    }

    private Specification<User> equalsStringIfPresent(String field, String value) {
        return (root, query, cb) -> (value == null || value.isBlank()) ? null : cb.equal(root.get(field), value);
    }

    private Specification<User> containsIgnoreCaseIfPresent(String field, String value) {
        return (root, query, cb) -> {
            if (value == null || value.isBlank()) return null;
            return cb.like(cb.lower(root.get(field)), "%" + value.toLowerCase(Locale.ROOT) + "%");
        };
    }

    private Specification<User> customSpec(String custom) {
        return (root, query, cb) -> {
            if (custom == null || custom.isBlank()) return null;
            // custom is a free-form filter string from spec; support simple "field=value" pairs separated by comma.
            String[] parts = custom.split(",");
            jakarta.persistence.criteria.Predicate predicate = cb.conjunction();
            for (String part : parts) {
                String[] kv = part.split("=", 2);
                if (kv.length != 2) continue;
                String key = mapSortProperty(kv[0].trim());
                String value = kv[1].trim();
                if (value.isEmpty()) continue;
                try {
                    predicate = cb.and(predicate, cb.equal(root.get(key), value));
                } catch (IllegalArgumentException ignored) {
                    // Unknown field in custom filter: ignore this condition.
                }
            }
            return predicate;
        };
    }
}
