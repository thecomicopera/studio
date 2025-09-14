
'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/layout/header';
import { useTheme } from '@/context/theme-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { TtsVoice } from '@/lib/types';

const availableVoices: { value: TtsVoice, label: string }[] = [
    { value: 'Algenib', label: 'Algenib (Male)' },
    { value: 'Sirius', label: 'Sirius (Male)' },
    { value: 'Enif', label: 'Enif (Female)' },
    { value: 'Hadar', label: 'Hadar (Female)' },
];

const themes = [
    { value: 'dark', label: 'Aero (Default)' },
    { value: 'light', label: 'Light' },
    { value: 'theme-ocean', label: 'Ocean' },
    { value: 'theme-forest', label: 'Forest' },
    { value: 'theme-sunset', label: 'Sunset' },
    { value: 'theme-matrix', label: 'Matrix' },
    { value: 'theme-cyber', label: 'Cyber' },
    { value: 'theme-hot-lava', label: 'Hot Lava' },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [userPreferences, setUserPreferences] = useState('');
  const [ttsVoice, setTtsVoice] = useState<TtsVoice>('Algenib');

  useEffect(() => {
    const savedPrefs = localStorage.getItem('userSummaryPreferences');
    if (savedPrefs) {
      setUserPreferences(savedPrefs);
    }
    const savedVoice = localStorage.getItem('userTtsVoice');
    if (savedVoice) {
        setTtsVoice(savedVoice as TtsVoice);
    }
  }, []);

  const handleSavePreferences = () => {
    localStorage.setItem('userSummaryPreferences', userPreferences);
    localStorage.setItem('userTtsVoice', ttsVoice);
    toast({
      title: 'Preferences Saved',
      description: 'Your AI and voice settings have been updated.',
    });
  };

  const handleClearCache = () => {
    localStorage.removeItem('seenItemGuids');
    toast({
      title: 'Cache Cleared',
      description: 'Your "seen" items history has been cleared.',
    });
    // Optionally, you could trigger a state update in a global context
    // to immediately reflect this change in the UI, e.g., showing all items as unread.
  };

  return (
    <div className="min-h-screen bg-background bg-gradient-to-br from-background via-blue-50 to-background">
       <Header feeds={[]} onRemoveFeed={() => {}} selectedFeedUrl={null} onSelectFeed={() => {}} onAddFeed={async () => ''} />
       <div className="container mx-auto p-4 md:p-6 lg:p-8">
            <header className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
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
                                <Label key={t.value} htmlFor={`theme-${t.value}`} className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary">
                                    <RadioGroupItem value={t.value} id={`theme-${t.value}`} className="sr-only" />
                                    <span className="text-sm font-medium">{t.label}</span>
                                </Label>
                                ))}
                            </RadioGroup>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>AI & Content</CardTitle>
                        <CardDescription>Tailor how AI summarizes and presents content for you.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                         <div className="space-y-2">
                            <Label htmlFor="user-prefs">Summary Preferences</Label>
                            <Textarea
                                id="user-prefs"
                                value={userPreferences}
                                onChange={(e) => setUserPreferences(e.target.value)}
                                placeholder="e.g., focus on technology and startups, provide short, concise summaries"
                            />
                            <p className="text-sm text-muted-foreground">
                                Guide the AI to tailor summaries to your interests.
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="tts-voice">Text-to-Speech Voice</Label>
                            <Select value={ttsVoice} onValueChange={(value) => setTtsVoice(value as TtsVoice)}>
                                <SelectTrigger id="tts-voice" className="w-full md:w-1/2">
                                    <SelectValue placeholder="Select a voice" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableVoices.map(voice => (
                                        <SelectItem key={voice.value} value={voice.value}>{voice.label}</SelectItem>

                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-sm text-muted-foreground">
                                Choose the voice for listening to articles.
                            </p>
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
            </div>
       </div>
    </div>
  );
}
