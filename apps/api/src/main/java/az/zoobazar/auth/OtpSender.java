package az.zoobazar.auth;

public interface OtpSender {

    void send(String phone, String code);
}
