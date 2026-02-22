
'use client';

import { useState } from 'react';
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
import { Coffee, Crown, ShieldCheck, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useFirebase } from '@/firebase';
import { updateUserProfile } from '@/lib/firestore';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';

function SettingsContent() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const { profile, user, refreshProfile } = useAuth();
  const { firestore: db } = useFirebase();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleClearCache = () => {
    removeLocalStorageItem('seenItemGuids');
    toast({
      title: 'Cache Cleared',
      description: 'Your "seen" items history has been cleared.',
    });
  };

  const togglePremium = async () => {
    if (!user || !db) return;
    setIsUpdating(true);
    try {
      await updateUserProfile(db, user.uid, { isPremium: !profile?.isPremium });
      await refreshProfile();
      toast({
        title: profile?.isPremium ? 'Premium Disabled' : 'Premium Activated',
        description: profile?.isPremium 
          ? 'You have downgraded to the free tier.' 
          : 'Thank you for supporting Pocket Shelf!',
      });
    } catch (e: any) {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: e.message,
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleAdminMode = async (enabled: boolean) => {
    if (!user || !db) return;
    setIsUpdating(true);
    try {
      await updateUserProfile(db, user.uid, { isAdmin: enabled });
      await refreshProfile();
      toast({
        title: enabled ? 'Admin Mode On' : 'Admin Mode Off',
      });
    } catch (e: any) {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: e.message,
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
        <header className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Settings</h1>
            <p className="text-muted-foreground">Manage your application preferences.</p>
        </header>
        <div className="grid gap-6 max-w-4xl mx-auto">
            {/* Account Status Card */}
            <Card className="overflow-hidden border-primary/20">
                <div className="bg-primary/5 p-4 border-b border-primary/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Crown className={`h-5 w-5 ${profile?.isPremium ? 'text-amber-500' : 'text-muted-foreground'}`} />
                        <span className="font-bold font-headline uppercase tracking-wider text-sm">Account Status</span>
                    </div>
                    {profile?.isPremium ? (
                        <Badge variant="default" className="bg-amber-500 hover:bg-amber-600">Premium</Badge>
                    ) : (
                        <Badge variant="outline">Free Tier</Badge>
                    )}
                </div>
                <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="space-y-2">
                            <h3 className="text-xl font-bold">
                                {profile?.isPremium ? 'You are a Pocket Shelf Supporter' : 'Upgrade to Premium'}
                            </h3>
                            <p className="text-sm text-muted-foreground max-w-md">
                                {profile?.isPremium 
                                    ? 'Enjoy unlimited AI summaries, ad-free reading, and early access to new features.'
                                    : 'Unlock powerful AI insights, unlimited bookmarks, and support independent development.'}
                            </p>
                        </div>
                        <Button 
                            onClick={togglePremium} 
                            disabled={isUpdating}
                            variant={profile?.isPremium ? "outline" : "default"}
                            className="min-w-[140px]"
                        >
                            {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            {profile?.isPremium ? 'Cancel Premium' : 'Upgrade Now'}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Admin Controls (Only visible to admins or during development for testing) */}
            {profile?.isAdmin && (
                <Card className="border-destructive/30">
                    <CardHeader className="bg-destructive/5">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="h-5 w-5 text-destructive" />
                            <CardTitle>Admin Console</CardTitle>
                        </div>
                        <CardDescription>Administrative tools for managing feature flags.</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                        <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                            <div className="space-y-0.5">
                                <Label>Enable AI Globally</Label>
                                <p className="text-xs text-muted-foreground">Force-enable AI features for all users (Admin override).</p>
                            </div>
                            <Switch disabled />
                        </div>
                        <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                            <div className="space-y-0.5">
                                <Label>Self Admin Mode</Label>
                                <p className="text-xs text-muted-foreground">Keep this enabled to access administrative tools.</p>
                            </div>
                            <Switch 
                                checked={profile?.isAdmin} 
                                onCheckedChange={(val) => !val && toggleAdminMode(false)}
                                disabled={isUpdating}
                            />
                        </div>
                    </CardContent>
                </Card>
            )}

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
                    <CardDescription>If you enjoy using Pocket Shelf, consider showing your support!</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button asChild>
                        <a href="https://www.buymeacoffee.com/pocketshelf" target="_blank" rel="noopener noreferrer">
                            <Coffee className="mr-2 h-4 w-4" /> Buy Me a Coffee
                        </a>
                    </Button>
                </CardContent>
            </Card>
        </div>
   </div>
  );
}


export default function SettingsPage() {
  const router = useRouter();
  
  const handleSelectFeed = (url: string | null, category: string | null = null) => {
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
