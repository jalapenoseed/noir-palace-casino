# Noir Palace Casino

An iPhone-first, play-money casino. Pick a table for blackjack, poker, roulette, or baccarat, or switch to dice and slots.

## Browser edition

From the repository root, run `python3 -m http.server 8080 --directory dist`, then open http://localhost:8080. The browser game and its artwork are included. Game rules, the catalog, and presentation live in separate JavaScript files inside `dist/`.

## iPhone edition

Open `ios/NoirPalace.xcodeproj` on a Mac with Xcode. The SwiftUI app hosts a bundled WebKit game with its own local save. See [iOS setup](ios/README.md) for simulator and device instructions.
