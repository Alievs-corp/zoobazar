package az.zoobazar.payment;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;

final class EpointSignature {

    private EpointSignature() {
    }

    static String encode(String json) {
        return Base64.getEncoder().encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }

    static String decode(String data) {
        return new String(Base64.getDecoder().decode(data), StandardCharsets.UTF_8);
    }

    static String sign(String privateKey, String data) {
        String concatenated = privateKey + data + privateKey;
        return Base64.getEncoder().encodeToString(sha1(concatenated.getBytes(StandardCharsets.UTF_8)));
    }

    static boolean verify(String privateKey, String data, String presented) {
        if (data == null || presented == null) {
            return false;
        }
        byte[] expected = sign(privateKey, data).getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, presented.trim().getBytes(StandardCharsets.UTF_8));
    }

    private static byte[] sha1(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-1").digest(input);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
