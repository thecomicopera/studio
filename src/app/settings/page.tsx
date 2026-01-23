
'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/layout/header';
import { useTheme } from '@/context/theme-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { removeLocalStorageItem } from '@/lib/safe-local-storage';
import { themes } from '@/lib/themes';
import { Coffee } from 'lucide-react';

function SettingsContent() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const handleClearCache = () => {
    removeLocalStorageItem('seenItemGuids');
    toast({
      title: 'Cache Cleared',
      description: 'Your "seen" items history has been cleared.',
    });
  };

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
        <header className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Settings</h1>
            <p className="text-muted-foreground">Manage your application preferences.</p>
        </header>
        <div className="grid gap-6 max-w-4xl mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle>Appearance</CardTitle>
                    <CardDescription>Customize the look and feel of the application.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <Label>Theme</Label>
                         <RadioGroup value={theme} onValueChange={(value) => setTheme(value as any)} className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {themes.map((t) => (
                            <Label key={t.name} htmlFor={`theme-${t.name}`} className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                                <RadioGroupItem value={t.name} id={`theme-${t.name}`} className="sr-only" />
                                <span className="text-sm font-medium">{t.label}</span>
                            </Label>
                            ))}
                        </RadioGroup>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Data Management</CardTitle>
                    <CardDescription>Manage your local application data.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border p-4">
                        <div className="space-y-1">
                            <p className="font-medium">Clear Read History</p>
                            <p className="text-sm text-muted-foreground">
                                This will permanently delete the record of which articles you've seen.
                            </p>
                        </div>
                        <Button variant="destructive" className="mt-2 sm:mt-0" onClick={handleClearCache}>
                            Clear Cache
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Support Development</CardTitle>
                    <CardDescription>If you enjoy using ThreadTangler, consider showing your support!</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button asChild>
                        <a href="https://www.buymeacoffee.com/your-username" target="_blank" rel="noopener noreferrer">
                            <Coffee className="mr-2 h-4 w-4" /> Buy Me a Coffee
                        </a>
                    </Button>
                     <p className="text-xs text-muted-foreground mt-2">
                        Remember to replace the link with your own "Buy Me a Coffee" URL.
                    </p>
                </CardContent>
            </Card>
        </div>
   </div>
  );
}


export default function SettingsPage() {
  const router = useRouter();
  
  const handleSelectFeed = (url: string | null, category: string | null = null) => {
    // When a feed is selected in the mobile menu, it should navigate home
    // The main page will handle the state update
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-background bg-gradient-to-br from-background via-blue-50 to-background">
      <Header
        selectedFeedUrl={null} 
        selectedCategory={null}
        onSelectFeed={handleSelectFeed}
      />
      <SettingsContent />
    </div>
  );
}
