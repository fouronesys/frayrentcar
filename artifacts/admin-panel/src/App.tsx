import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Route, Switch, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError, useGetAdminDashboard } from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Fleet from "@/pages/fleet";
import Bookings from "@/pages/bookings";
import Push from "@/pages/push";
import Settings from "@/pages/settings";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: false } } });

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#d6b26a",
    colorForeground: "#f4efe6",
    colorMutedForeground: "#a29a8c",
    colorDanger: "#dc5147",
    colorBackground: "#15130f",
    colorInput: "#1d1a16",
    colorInputForeground: "#f4efe6",
    colorNeutral: "#f4efe6",
    fontFamily: "'Manrope', sans-serif",
    borderRadius: "0.625rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "!bg-[#15130f]/80 backdrop-blur-xl border border-[#d6b26a]/20 rounded-2xl w-[440px] max-w-full overflow-hidden shadow-2xl",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "!text-[#f4efe6] !font-bold !tracking-tight",
    headerSubtitle: "!text-[#a29a8c]",
    socialButtonsBlockButtonText: "!text-[#f4efe6] !font-medium",
    formFieldLabel: "!text-[#d9d1c3]",
    footerActionLink: "!text-[#d6b26a] !font-semibold",
    footerActionText: "!text-[#a29a8c]",
    dividerText: "!text-[#8a8274]",
    identityPreviewEditButton: "!text-[#d6b26a]",
    formFieldSuccessText: "!text-[#5cbf8f]",
    alertText: "!text-[#f4efe6]",
    logoBox: "!h-14 justify-center",
    logoImage: "!h-14 !w-14",
    socialButtonsBlockButton: "!bg-[#1d1a16] !border-[#3a3125]",
    formButtonPrimary: "!bg-gradient-to-b !from-[#e3c27f] !to-[#a8803f] !text-[#110f0c] !font-bold !shadow-none !border-0",
    formFieldInput: "!bg-[#1d1a16] !border-[#3a3125] !text-[#f4efe6]",
    footerAction: "!bg-transparent",
    dividerLine: "!bg-[#3a3125]",
    alert: "!bg-[#2a1715] !border-[#5a2a25]",
    otpCodeFieldInput: "!bg-[#1d1a16] !border-[#3a3125] !text-[#f4efe6]",
    formFieldRow: "",
    main: "",
  },
};

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] bg-background lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <img src={`${import.meta.env.BASE_URL}hero-showroom.png`} alt="" className="kenburns absolute inset-0 h-full w-full object-cover object-[70%_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-black/90" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/60" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <img src={`${basePath}/logo.svg`} alt="" className="h-11 w-11" />
            <div className="font-display text-lg font-bold tracking-tight">FRAY <span className="gold-text">RENT CAR</span></div>
          </div>
          <div className="max-w-md">
            <div className="tick !text-[#e3c27f]">Showroom privado · República Dominicana</div>
            <h2 className="mt-4 font-display text-5xl font-extrabold leading-[0.95] tracking-tight">Cada llave,<br /><span className="gold-text">bajo tu firma.</span></h2>
            <p className="mt-5 text-sm leading-relaxed text-white/70">Tarifas en dólares, calendario por vehículo, reservas por WhatsApp y avisos push. La cabina del propietario de Fray Rent Car.</p>
            <div className="gold-line mt-8 w-40" />
          </div>
        </div>
      </div>
      <div className="relative flex items-center justify-center overflow-hidden px-4 py-10">
        <img src={`${import.meta.env.BASE_URL}hero-showroom.png`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25 lg:hidden" />
        <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,hsl(40_56%_62%/0.12),transparent_65%)]" />
        <div className="relative w-full">
          <div className="tick mb-5 text-center">Fray Rent Car · Acceso del propietario</div>
          {children}
        </div>
      </div>
    </div>
  );
}

function SignInPage() {
  return (
    <>
      <Show when="signed-in"><Redirect to="/dashboard" /></Show>
      <Show when="signed-out">
        <AuthFrame>
          <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
        </AuthFrame>
      </Show>
    </>
  );
}

function SignUpPage() {
  return (
    <>
      <Show when="signed-in"><Redirect to="/dashboard" /></Show>
      <Show when="signed-out">
        <AuthFrame>
          <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
        </AuthFrame>
      </Show>
    </>
  );
}

function HomeGate() {
  return (
    <>
      <Show when="signed-in"><Redirect to="/dashboard" /></Show>
      <Show when="signed-out"><Redirect to="/sign-in" /></Show>
    </>
  );
}

// El servidor decide qué cuentas administran; aquí solo se explica el rechazo.
function AdminOnly({ children }: { children: ReactNode }) {
  const { error } = useGetAdminDashboard();
  const { signOut } = useClerk();
  if (error instanceof ApiError && error.status === 403) {
    return (
      <div className="grid min-h-[100dvh] place-items-center p-6 text-center">
        <div className="max-w-sm space-y-4">
          <h1 className="font-display text-2xl font-bold">Esta cuenta no tiene acceso</h1>
          <p className="text-sm text-muted-foreground">Entra con un correo autorizado de Fray Rent Car.</p>
          <button onClick={() => signOut()} className="gold-btn rounded-md px-5 py-2 text-sm font-bold" data-testid="button-no-access-signout">Cerrar sesión</button>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function protect(Page: ComponentType) {
  return function Protected() {
    return (
      <>
        <Show when="signed-in"><AdminOnly><Page /></AdminOnly></Show>
        <Show when="signed-out"><Redirect to="/sign-in" /></Show>
      </>
    );
  };
}

const PDashboard = protect(Dashboard);
const PFleet = protect(Fleet);
const PBookings = protect(Bookings);
const PPush = protect(Push);
const PSettings = protect(Settings);

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: "Bienvenido de vuelta", subtitle: "Entra a la cabina de Fray Rent Car" } },
        signUp: { start: { title: "Crea tu cuenta", subtitle: "Administra tu flota desde un solo lugar" } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <RoutedErrorBoundary>
            <Switch>
              <Route path="/" component={HomeGate} />
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={SignUpPage} />
              <Route path="/dashboard" component={PDashboard} />
              <Route path="/fleet" component={PFleet} />
              <Route path="/bookings" component={PBookings} />
              <Route path="/push" component={PPush} />
              <Route path="/settings" component={PSettings} />
              <Route component={NotFound} />
            </Switch>
          </RoutedErrorBoundary>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
