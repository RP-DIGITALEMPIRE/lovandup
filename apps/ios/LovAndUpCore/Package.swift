// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "LovAndUpCore",
    platforms: [
        .iOS(.v17),
        .macOS(.v14),
    ],
    products: [
        .library(name: "LovAndUpCore", targets: ["LovAndUpCore"]),
    ],
    targets: [
        .target(
            name: "LovAndUpCore",
            path: "Sources/LovAndUpCore"
        ),
        .testTarget(
            name: "LovAndUpCoreTests",
            dependencies: ["LovAndUpCore"],
            path: "Tests/LovAndUpCoreTests"
        ),
    ]
)
