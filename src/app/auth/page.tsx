'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useFirebase } from '@/firebase';

const formSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z
    .string()
    .min(6, { message: 'Password must be at least 6 characters.' }),
});

type AuthFormValues = z.infer<typeof formSchema>;

const GoogleIcon = () => (
    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
);


export default function AuthPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('signin');
  const { areServicesAvailable, auth } = useFirebase();

  const form = useForm<AuthFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleAuthError = (error: any) => {
    let description = error.message;

    // Specific handling for common custom domain errors
    if (error.code === 'auth/unauthorized-domain') {
      description = "This domain (pocketfeed.app) is not authorized for sign-in in the Firebase Console. Please add it to Authentication > Settings > Authorized domains.";
    } else if (error.code === 'auth/operation-not-allowed') {
      description = "The requested sign-in provider (e.g., Google) is not enabled in the Firebase Console.";
    } else if (error.code === 'auth/popup-blocked') {
      description = "The sign-in popup was blocked by your browser. Please allow popups for this site.";
    }

    toast({
      variant: 'destructive',
      title: 'Authentication Failed',
      description: description,
    });
  };

  const handleEmailSubmit = async (values: AuthFormValues) => {
    if (!areServicesAvailable || !auth) {
      toast({
        variant: 'destructive',
        title: 'Configuration Error',
        description: 'Firebase is not configured properly.',
      });
      return;
    }

    setIsEmailLoading(true);
    try {
      if (activeTab === 'signin') {
        await signInWithEmailAndPassword(auth, values.email, values.password);
      } else {
        await createUserWithEmailAndPassword(
          auth,
          values.email,
          values.password
        );
      }
      router.push('/');
    } catch (error: any) {
      handleAuthError(error);
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!areServicesAvailable || !auth) {
      toast({
        variant: 'destructive',
        title: 'Configuration Error',
        description: 'Firebase is not configured properly.',
      });
      return;
    }

    setIsGoogleLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      router.push('/');
    } catch (error: any) {
      handleAuthError(error);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  if (!areServicesAvailable) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-sm">
          <CardHeader className="text-center">
            <CardTitle>Configuration Error</CardTitle>
            <CardDescription>
              Firebase is not configured. Please ensure your project credentials are set up.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Tabs
        defaultValue="signin"
        className="w-full max-w-sm"
        onValueChange={(tab) => {
          setActiveTab(tab);
          form.reset();
        }}
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="signin">Sign In</TabsTrigger>
          <TabsTrigger value="signup">Sign Up</TabsTrigger>
        </TabsList>
        <TabsContent value="signin">
          <AuthCard
            title="Sign In"
            description="Access your personalized feed collection."
            form={form}
            onEmailSubmit={handleEmailSubmit}
            onGoogleSubmit={handleGoogleSignIn}
            isEmailLoading={isEmailLoading}
            isGoogleLoading={isGoogleLoading}
            buttonText="Sign In"
          />
        </TabsContent>
        <TabsContent value="signup">
          <AuthCard
            title="Sign Up"
            description="Create an account to save your feeds."
            form={form}
            onEmailSubmit={handleEmailSubmit}
            onGoogleSubmit={handleGoogleSignIn}
            isEmailLoading={isEmailLoading}
            isGoogleLoading={isGoogleLoading}
            buttonText="Sign Up"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface AuthCardProps {
  title: string;
  description: string;
  form: any;
  onEmailSubmit: (values: AuthFormValues) => void;
  onGoogleSubmit: () => void;
  isEmailLoading: boolean;
  isGoogleLoading: boolean;
  buttonText: string;
}

function AuthCard({
  title,
  description,
  form,
  onEmailSubmit,
  onGoogleSubmit,
  isEmailLoading,
  isGoogleLoading,
  buttonText,
}: AuthCardProps) {
  const isLoading = isEmailLoading || isGoogleLoading;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onEmailSubmit)} className="space-y-4">
                <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                        <Input placeholder="you@example.com" {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                        <Input type="password" placeholder="••••••" {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <Button type="submit" className="w-full" disabled={isLoading}>
                {isEmailLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {buttonText}
                </Button>
            </form>
            </Form>
            <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                    Or continue with
                    </span>
                </div>
            </div>
             <Button variant="outline" className="w-full" onClick={onGoogleSubmit} disabled={isLoading}>
                {isGoogleLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <GoogleIcon />
                )}
                Google
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}