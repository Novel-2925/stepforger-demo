# stepforger

A Flutter and React educational game with a shared Node/SQLite backend.

Launching **StepForger (Chrome)** from VS Code automatically starts the backend.
For launches outside VS Code, start the backend before pressing START in the student app:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-api.ps1
```

Alternatively run `npm run server` in a separate terminal and leave it running.
The application opens the student interface. Student progress, inventory and character customizations stay saved in the existing shared database.

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Learn Flutter](https://docs.flutter.dev/get-started/learn-flutter)
- [Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Flutter learning resources](https://docs.flutter.dev/reference/learning-resources)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.
