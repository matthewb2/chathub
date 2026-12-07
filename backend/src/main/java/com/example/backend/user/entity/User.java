package com.example.backend.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Map;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(length = 255)
    private String password;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 50)
    private String type = "user";

    @Column(name = "login_type", length = 50)
    private String loginType;

    @Column(length = 50)
    private String phone;

    @Column(length = 255)
    private String address;

    @Column(length = 500)
    private String image;

    @Convert(converter = ExtraMapConverter.class)
    @Column(columnDefinition = "TEXT")
    private Map<String, String> extra;

    @Column(name = "provider_account_id", length = 255)
    private String providerAccountId;

    @Column(nullable = false)
    private int notifications = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected User() {
    }

    public User(String email, String password, String name, String type, String loginType,
                String phone, String address, String image, Map<String, String> extra, String providerAccountId) {
        this.email = email;
        this.password = password;
        this.name = name;
        this.type = (type == null || type.isBlank()) ? "user" : type;
        this.loginType = loginType;
        this.phone = phone;
        this.address = address;
        this.image = image;
        this.extra = extra;
        this.providerAccountId = providerAccountId;
    }

    @PrePersist
    public void prePersist() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.type == null || this.type.isBlank()) {
            this.type = "user";
        }
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getPassword() { return password; }
    public String getName() { return name; }
    public String getType() { return type; }
    public String getLoginType() { return loginType; }
    public String getPhone() { return phone; }
    public String getAddress() { return address; }
    public String getImage() { return image; }
    public Map<String, String> getExtra() { return extra; }
    public String getProviderAccountId() { return providerAccountId; }
    public int getNotifications() { return notifications; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void setPassword(String password) { this.password = password; }
    public void setName(String name) { this.name = name; }
    public void setType(String type) { this.type = type; }
    public void setLoginType(String loginType) { this.loginType = loginType; }
    public void setPhone(String phone) { this.phone = phone; }
    public void setAddress(String address) { this.address = address; }
    public void setImage(String image) { this.image = image; }
    public void setExtra(Map<String, String> extra) { this.extra = extra; }
    public void setProviderAccountId(String providerAccountId) { this.providerAccountId = providerAccountId; }
    public void setNotifications(int notifications) { this.notifications = notifications; }
}
