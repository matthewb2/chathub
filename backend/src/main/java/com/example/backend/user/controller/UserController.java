package com.example.backend.user.controller;

import com.example.backend.user.dto.UserDtos.ApiItemResponse;
import com.example.backend.user.dto.UserDtos.ApiListResponse;
import com.example.backend.user.dto.UserDtos.CreateUserRequest;
import com.example.backend.user.dto.UserDtos.LoginRequest;
import com.example.backend.user.dto.UserDtos.LoginUserResponse;
import com.example.backend.user.dto.UserDtos.LoginWithRequest;
import com.example.backend.user.dto.UserDtos.LoginWithUserResponse;
import com.example.backend.user.dto.UserDtos.SignupOAuthRequest;
import com.example.backend.user.dto.UserDtos.UserDetailResponse;
import com.example.backend.user.dto.UserDtos.UserResponse;
import com.example.backend.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/users/signup/oauth")
    public ApiItemResponse<UserResponse> signupOAuth(@RequestBody @Valid SignupOAuthRequest request) {
        return userService.signupOAuth(request);
    }

    @PostMapping("/users/login")
    public ApiItemResponse<LoginUserResponse> login(
            @RequestBody @Valid LoginRequest request,
            @RequestParam(name = "expiresIn", required = false, defaultValue = "1d") String expiresIn
    ) {
        return userService.login(request, expiresIn);
    }

    @PostMapping("/users/login/with")
    public LoginWithUserResponse loginWith(@RequestBody @Valid LoginWithRequest request) {
        return userService.loginWith(request);
    }

    @GetMapping({"/users", "/users/"})
    public ApiListResponse<UserDetailResponse> getUsers(
            @RequestParam(name = "_id", required = false) Long id,
            @RequestParam(name = "email", required = false) String email,
            @RequestParam(name = "name", required = false) String name,
            @RequestParam(name = "phone", required = false) String phone,
            @RequestParam(name = "type", required = false) String type,
            @RequestParam(name = "address", required = false) String address,
            @RequestParam(name = "custom", required = false) String custom,
            @RequestParam(name = "page", required = false) Integer page,
            @RequestParam(name = "limit", required = false) Integer limit,
            @RequestParam(name = "sort", required = false) String sort
    ) {
        return userService.getUsers(id, email, name, phone, type, address, custom, page, limit, sort);
    }

    @PostMapping({"/users", "/users/"})
    public ApiItemResponse<UserResponse> createUser(@RequestBody @Valid CreateUserRequest request) {
        return userService.createUser(request);
    }

    @GetMapping("/users/name")
    public Map<String, String> checkName(
            @RequestParam(name = "name") String name,
            @RequestParam(name = "email", required = false) String email
    ) {
        return userService.checkName(name, email);
    }

    @GetMapping("/users/email")
    public Map<String, String> checkEmail(@RequestParam(name = "email") String email) {
        return userService.checkEmail(email);
    }
}
