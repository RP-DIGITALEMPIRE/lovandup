import XCTest
@testable import LovAndUpCore

final class ContractTests: XCTestCase {
    func testCanonicalContractMetadata() {
        XCTAssertEqual(LovAndUpContract.brandName, "lov&Up")
        XCTAssertEqual(FeatureFlags.enableTrouple, false)
        XCTAssertEqual(CanonicalNavigation.defaultTab, .today)
        XCTAssertEqual(CanonicalNavigation.tabs.count, 5)
        XCTAssertEqual(LovAndUpThemeRegistry.all.count, 4)
        XCTAssertEqual(LovAndUpThemeRegistry.tokens(for: .nuit).isDark, true)
    }

    func testSnapshotDecodingCompatibility() throws {
        let json = """
        {
          "space": {
            "id": "space-rh",
            "inviteCode": "RAPH26",
            "mode": "couple",
            "startDate": "2024-06-15",
            "createdAt": "2024-06-15",
            "joinedMemberIds": ["alex", "sam"],
            "members": {
              "alex": {
                "id": "alex",
                "name": "Raphaël",
                "emoji": "compass",
                "color": "#2A5648",
                "loveLanguage": "temps",
                "kiffs": ["Café filtre"]
              }
            }
          },
          "theme": "editorial",
          "moods": [
            {
              "date": "2026-11-26",
              "memberId": "alex",
              "personal": 17,
              "relation": 20,
              "tag": "Énergique",
              "checkin": {
                "somatic": 5,
                "cognitive": 5,
                "emotional": "joyeux",
                "relational": 6,
                "need": "savoure"
              }
            }
          ],
          "events": [],
          "customEventCategories": [],
          "disputes": [],
          "truthDareChallenges": [],
          "offeredCoupons": [],
          "updatedAt": "2026-11-26T12:00:00Z"
        }
        """
        let decoded = try JSONDecoder().decode(SpaceSnapshot.self, from: Data(json.utf8))
        XCTAssertEqual(decoded.space.inviteCode, "RAPH26")
        XCTAssertEqual(decoded.moods.first?.relation, 20)
        XCTAssertEqual(decoded.theme, .editorial)
    }
}
