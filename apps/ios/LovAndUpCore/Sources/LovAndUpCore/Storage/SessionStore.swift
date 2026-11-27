import Foundation
#if canImport(Security)
import Security
#endif

/// Persistance sécurisée iOS :
/// - Jeton JWT dans le Keychain Apple sur iOS (repli UserDefaults en tests CLI)
/// - Préférences non sensibles (`apiBaseURL`, `activeTheme`) dans UserDefaults
public protocol SessionTokenStore: Sendable {
    func save(token: String)
    func loadToken() -> String?
    func clear()
    func saveApiBaseURL(_ urlString: String)
    func loadApiBaseURL() -> String?
    func saveTheme(_ theme: ThemeId)
    func loadTheme() -> ThemeId
}

public struct KeychainSessionStore: SessionTokenStore {
    private let service = "app.lovandup.ios"
    private let account = "jwt_access_token"
    private let apiURLKey = "app.lovandup.ios.api_base_url"
    private let themeKey = "app.lovandup.ios.active_theme"

    public init() {}

    public func save(token: String) {
        #if canImport(Security) && os(iOS)
        let data = Data(token.utf8)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
        SecItemDelete(query as CFDictionary)
        var attrs = query
        attrs[kSecValueData as String] = data
        SecItemAdd(attrs as CFDictionary, nil)
        #else
        UserDefaults.standard.set(token, forKey: "\(service).\(account)")
        #endif
    }

    public func loadToken() -> String? {
        #if canImport(Security) && os(iOS)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var result: AnyObject?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data else {
            return nil
        }
        return String(data: data, encoding: .utf8)
        #else
        return UserDefaults.standard.string(forKey: "\(service).\(account)")
        #endif
    }

    public func clear() {
        #if canImport(Security) && os(iOS)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
        SecItemDelete(query as CFDictionary)
        #else
        UserDefaults.standard.removeObject(forKey: "\(service).\(account)")
        #endif
    }

    public func saveApiBaseURL(_ urlString: String) {
        let trimmed = urlString.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }
        UserDefaults.standard.set(trimmed, forKey: apiURLKey)
    }

    public func loadApiBaseURL() -> String? {
        UserDefaults.standard.string(forKey: apiURLKey)
    }

    public func saveTheme(_ theme: ThemeId) {
        UserDefaults.standard.set(theme.rawValue, forKey: themeKey)
    }

    public func loadTheme() -> ThemeId {
        if let raw = UserDefaults.standard.string(forKey: themeKey),
           let parsed = ThemeId(rawValue: raw) {
            return parsed
        }
        return LovAndUpThemeRegistry.defaultTheme
    }
}
