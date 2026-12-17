# 📁 Struktura folderów dla plików

## Lokalizacja plików

Wszystkie pliki są przechowywane lokalnie w folderze `uploads/` w katalogu backend:

```
backend/
├── uploads/
│   ├── videos/       # Pliki wideo lekcji
│   ├── pdfs/         # Materiały PDF do lekcji
│   ├── thumbnails/   # Miniaturki kursów
│   └── avatars/      # Avatary użytkowników
```

## Ścieżki w bazie danych

W bazie danych przechowujemy **względne ścieżki** do plików:

- **Lekcje (videoPath)**: `videos/lesson-123.mp4` → `uploads/videos/lesson-123.mp4`
- **Lekcje (pdfPath)**: `pdfs/material-456.pdf` → `uploads/pdfs/material-456.pdf`
- **Kursy (thumbnailUrl)**: `thumbnails/course-789.jpg` → `uploads/thumbnails/course-789.jpg`
- **Użytkownicy (avatarUrl)**: `avatars/user-321.png` → `uploads/avatars/user-321.png`

## Odczyt metadanych wideo

System automatycznie odczytuje długość wideo z metadanych pliku używając `ffprobe`:

- Jeśli lekcja ma `videoPath` i plik istnieje lokalnie → odczytuje długość z metadanych
- Jeśli lekcja nie ma filmu → domyślnie 2 minuty (120 sekund)
- Jeśli nie można odczytać metadanych (np. plik nie istnieje, to URL) → używa domyślnej wartości 2 minuty

## Postęp w kursie

**Lekcje są oznaczane jako ukończone przez kliknięcie** (przez endpoint `POST /students/me/lessons/:lessonId/complete`).

Postęp kursu jest obliczany na podstawie:
- **Czas obejrzany** = suma czasu wszystkich obejrzanych lekcji
- **Czas całkowity** = suma czasu wszystkich lekcji w kursie
- **Procent postępu** = (czas obejrzany / czas całkowity) × 100%

## Przykład użycia

```javascript
// W bazie danych:
lesson.videoPath = "videos/lesson-1.mp4"

// System automatycznie:
// 1. Sprawdza czy plik istnieje w uploads/videos/lesson-1.mp4
// 2. Odczytuje metadane wideo (długość)
// 3. Używa tej długości do obliczenia postępu
```

## Uwagi

- Pliki wideo powinny być w formatach obsługiwanych przez `ffprobe` (MP4, AVI, MOV, itp.)
- Jeśli plik nie istnieje lokalnie, system używa domyślnej wartości 2 minuty
- Dla lekcji bez filmu zawsze używana jest wartość 2 minuty (120 sekund)

