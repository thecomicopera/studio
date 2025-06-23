import Header from '@/components/layout/header';
import MainContent from '@/components/layout/main-content';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background bg-gradient-to-br from-background via-secondary/50 to-background">
      <Header />
      <main className="flex-1 container mx-auto p-4 md:p-6 lg:p-8">
        <MainContent />
      </main>
      <footer className="py-4">
        <p className="text-center text-xs text-muted-foreground">
          AeroReader - Your personal feed curator.
        </p>
      </footer>
    </div>
  );
}
