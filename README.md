# AeroReader

AeroReader is a modern, web-based RSS, podcast, and video feed reader inspired by the Frutiger Aero design aesthetic of the late 2000s. It combines glossy textures, skeuomorphic elements, and a clean, airy layout to create a unique and nostalgic reading experience.

The application is built with a modern tech stack, providing a fast, responsive, and feature-rich platform for curating and consuming your favorite online content.

https://github.com/user-attachments/assets/5113f01c-6d2c-4749-8c9a-b44c2081d6f2

## Features

- **Multi-Format Feed Support**: Subscribe to standard RSS feeds for articles, podcasts (with audio enclosures), and video feeds (e.g., Odysee).
- **Frutiger Aero UI**: A unique user interface with a nostalgic yet clean design, featuring gradients, glossy buttons, and a responsive, card-based layout.
- **Firebase User Accounts**: Secure sign-up and sign-in with Firebase Authentication (email/password). User data, including feed subscriptions and bookmarks, is securely stored and synced across devices.
- **Personalized Feed Management**:
  - Add, remove, and reorder your feed subscriptions.
  - Your personalized feed list is saved to your Firebase account.
- **Integrated Media Players**:
  - **Audio Player**: An embedded player for podcast episodes on each article card.
  - **Video Player**: An embedded player for video feed items.
- **Global Audio Queue**: Add podcast episodes to a persistent playback queue. A global player at the bottom of the screen allows you to control playback while browsing other articles.
- **Bookmarking**: Save your favorite articles and episodes to a dedicated "Bookmarked" section.
- **Reading Time Estimates**: Automatically calculated reading times for articles help you decide what to read based on your available time.
- **Customizable Layout**: Switch between a spacious **Grid View** and a compact **List View** to suit your browsing style.
- **Responsive Design**: A seamless experience across desktop and mobile devices, with a slide-out menu for navigation on smaller screens.

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **UI Components**: [ShadCN UI](https://ui.shadcn.com/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Backend & Database**: [Firebase](https://firebase.google.com/) (Authentication & Firestore)
- **Generative AI**: [Genkit](https://firebase.google.com/docs/genkit) (for potential future AI-powered features)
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
