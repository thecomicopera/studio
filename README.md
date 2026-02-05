# FeedShelf

FeedShelf is a quiet shelf for your blogs and podcasts. It's a modern, web-based RSS, podcast, and video feed reader designed to put you back in control of your information diet. Browse your feeds like books on a shelf, with a clean interface and multiple customizable themes.

The application is built with a modern tech stack, providing a fast, responsive, and feature-rich platform for curating and consuming content from your favorite creators, free from the noise of algorithm-driven platforms.

## The Vision: Your Quiet Shelf

In a world where social media is fragmenting, FeedShelf serves as your personal reading room. Our goal is to empower you to follow *creators* and *topics*, regardless of the platform. The platform becomes an implementation detail; the relationship between you and the creator is what matters. This is a slower, more deliberate way to engage with the open web, emphasizing a desktop-first reading experience where you can scan many "spines" at once.

## Features

- **Universal Subscriptions**: Add feeds by URL for articles, podcasts (with audio enclosures), and videos.

- **Firebase User Accounts**: Secure sign-up and sign-in with Firebase Authentication. Your personalized feed list and bookmarks are securely stored and synced across devices.
- **Personalized Feed Management**:
  - Add and remove feed subscriptions.
  - Reorder your feed list to create a layout that's perfect for you.
- **Integrated Media Players**:
  - **Audio Player**: An embedded player for podcast episodes.
  - **Video Player**: An embedded player for video feed items.
- **Global Audio Queue**: Add podcast episodes to a persistent playback queue. A global player allows you to control playback while browsing.
- **Bookmarking**: Save your favorite articles and episodes to a dedicated "Bookmarked" section.
- **Reading Time Estimates**: See automatically calculated reading times for articles.
- **Customizable Layout**: Switch between a spacious **Grid View** and a compact **List View**.
- **Customizable Themes**: Choose from a variety of color schemes, including light and dark modes, to personalize your reading environment.

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **UI Components**: [ShadCN UI](https://ui.shadcn.com/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Backend & Database**: [Firebase](https://firebase.google.com/) (Authentication & Firestore)
- **Generative AI**: [Genkit](https://firebase.google.com/docs/genkit) (for future AI-powered features)
- **Icons**: [Lucide React](https://lucide.dev/)

## Getting Started

This project is set up to run within Firebase Studio.

1.  **Firebase Configuration**: The application is pre-configured to connect to a Firebase project. User authentication and Firestore are used out-of-the-box.
2.  **Run the Development Server**:
    ```bash
    npm run dev
    ```
3.  **Open the App**: Open your browser to the local development URL provided.

You can start by adding a new feed URL using the "Add Feed" button. To see user-specific features like saving feeds and bookmarks, create an account or sign in.
