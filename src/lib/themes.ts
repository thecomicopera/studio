
export type Theme = {
    name: string;
    label: string;
    light: Record<string, string>;
    dark: Record<string, string>;
};

const defaultTheme = {
    name: 'dark',
    label: 'Aero (Default)',
    light: {
        background: '180 25% 95%',
        foreground: '220 15% 25%',
        card: '180 25% 100%',
        'card-foreground': '220 15% 25%',
        popover: '180 25% 100%',
        'popover-foreground': '220 15% 25%',
        primary: '172 45% 60%',
        'primary-foreground': '172 100% 10%',
        secondary: '180 20% 90%',
        'secondary-foreground': '220 15% 25%',
        muted: '180 20% 90%',
        'muted-foreground': '220 15% 45%',
        accent: '158 56% 75%',
        'accent-foreground': '158 100% 15%',
        destructive: '0 84.2% 60.2%',
        'destructive-foreground': '0 0% 98%',
        border: '180 15% 88%',
        input: '180 15% 92%',
        ring: '172 45% 70%',
    },
    dark: {
        background: '215 30% 10%',
        foreground: '210 40% 98%',
        card: '215 30% 15%',
        'card-foreground': '210 40% 98%',
        popover: '222 84% 6%',
        'popover-foreground': '210 40% 98%',
        primary: '172 45% 71%',
        'primary-foreground': '172 100% 10%',
        secondary: '210 30% 22%',
        'secondary-foreground': '210 40% 98%',
        muted: '210 30% 18%',
        'muted-foreground': '210 40% 70%',
        accent: '158 56% 85%',
        'accent-foreground': '158 100% 15%',
        destructive: '0 62.8% 30.6%',
        'destructive-foreground': '0 0% 98%',
        border: '210 30% 25%',
        input: '210 30% 16%',
        ring: '172 45% 81%',
    },
};

const lightTheme: Theme = {
    name: 'light',
    label: 'Light',
    light: defaultTheme.light,
    dark: defaultTheme.light, // Forcing light mode even if system is dark
};


export const themes: Theme[] = [
    defaultTheme,
    lightTheme,
    {
        name: 'ocean',
        label: 'Ocean',
        light: {
            ...defaultTheme.light,
            background: '210 100% 90%',
            primary: '190 80% 50%',
            accent: '200 80% 60%',
        },
        dark: {
            ...defaultTheme.dark,
            background: '210 100% 12%',
            card: '210 100% 15%',
            primary: '185 92% 55%',
            secondary: '210 100% 25%',
            accent: '200 100% 60%',
            border: '210 100% 25%',
        }
    },
    {
        name: 'forest',
        label: 'Forest',
        light: {
            ...defaultTheme.light,
            background: '110 20% 90%',
            primary: '100 60% 40%',
            accent: '80 60% 50%',
        },
        dark: {
            ...defaultTheme.dark,
            background: '120 60% 10%',
            card: '120 60% 13%',
            primary: '90 75% 60%',
            secondary: '110 50% 20%',
            accent: '40 80% 60%',
        },
    },
    {
        name: 'sunset',
        label: 'Sunset',
        light: {
            ...defaultTheme.light,
            background: '30 100% 92%',
            primary: '35 100% 60%',
            accent: '50 100% 70%',
        },
        dark: {
            ...defaultTheme.dark,
            background: '25 100% 15%',
            card: '25 95% 18%',
            primary: '35 100% 70%',
            secondary: '15 80% 30%',
            accent: '50 100% 75%',
        },
    },
    {
        name: 'matrix',
        label: 'Matrix',
        light: {
            ...defaultTheme.light,
            background: '140 100% 95%',
            foreground: '140 100% 10%',
            primary: '130 100% 40%',
        },
        dark: {
            ...defaultTheme.dark,
            background: '150 100% 2%',
            foreground: '140 100% 70%',
            card: '150 80% 5%',
            primary: '130 100% 50%',
            secondary: '150 70% 10%',
            border: '150 100% 15%',
        },
    },
    {
        name: 'cyber',
        label: 'Cyber',
        light: {
            ...defaultTheme.light,
            background: '260 50% 95%',
            primary: '320 100% 60%',
            secondary: '180 90% 80%',
        },
        dark: {
            ...defaultTheme.dark,
            background: '260 50% 10%',
            card: '260 50% 14%',
            primary: '320 100% 70%',
            secondary: '180 90% 40%',
            'secondary-foreground': '180 100% 95%',
            accent: '50 100% 60%',
        },
    },
    {
        name: 'hot-lava',
        label: 'Hot Lava',
        light: {
            ...defaultTheme.light,
            background: '20 20% 95%',
            primary: '15 100% 55%',
            accent: '40 100% 55%',
        },
        dark: {
            ...defaultTheme.dark,
            background: '20 20% 5%',
            foreground: '30 100% 85%',
            card: '20 20% 8%',
            primary: '15 100% 60%',
            secondary: '10 90% 30%',
            accent: '40 100% 60%',
        },
    },
    {
        name: 'vintage-book',
        label: 'Vintage Book',
        light: {
            background: '45 30% 92%', /* Aged paper */
            foreground: '30 40% 20%', /* Dark sepia text */
            card: '45 30% 95%', /* Lighter paper for cards */
            'card-foreground': '30 40% 20%',
            popover: '45 30% 90%',
            'popover-foreground': '30 40% 20%',
            primary: '10 60% 40%', /* Burgundy / leather */
            'primary-foreground': '45 30% 95%',
            secondary: '40 25% 85%', /* Lighter sepia */
            'secondary-foreground': '30 40% 20%',
            muted: '40 25% 85%',
            'muted-foreground': '30 40% 35%',
            accent: '40 60% 55%', /* Muted gold */
            'accent-foreground': '40 100% 10%',
            destructive: '0 70% 50%',
            'destructive-foreground': '0 0% 98%',
            border: '30 20% 80%',
            input: '45 25% 88%',
            ring: '10 60% 50%',
        },
        dark: {
            background: '35 25% 15%',
            foreground: '45 20% 85%',
            card: '35 25% 18%',
            'card-foreground': '45 20% 85%',
            popover: '35 25% 12%',
            'popover-foreground': '45 20% 85%',
            primary: '30 60% 60%',
            'primary-foreground': '30 100% 10%',
            secondary: '40 20% 25%',
            'secondary-foreground': '45 20% 85%',
            muted: '40 20% 22%',
            'muted-foreground': '45 20% 65%',
            accent: '45 50% 55%',
            'accent-foreground': '45 100% 10%',
            destructive: '0 60% 50%',
            'destructive-foreground': '0 0% 98%',
            border: '35 20% 30%',
            input: '35 20% 35%',
            ring: '30 60% 70%',
        },
    },
];
