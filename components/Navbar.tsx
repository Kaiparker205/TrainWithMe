"use client";
import { useState, useEffect } from "react";
import { Menu, X, LogIn, ChevronDown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface NavDropdownItem {
  name: string;
  href: string;
  description?: string;
}

interface NavGroup {
  label: string;
  items: NavDropdownItem[];
  auth?: boolean;
}

const navGroups: NavGroup[] = [
  {
    label: "Explore",
    items: [
      { name: "Services", href: "#services", description: "What we offer" },
      { name: "Sport Videos", href: "#sport-videos", description: "Watch training clips" },
      { name: "Testimonials", href: "#testimonials", description: "What athletes say" },
    ],
  },
  {
    label: "Training",
    items: [
      { name: "Sport Zones", href: "/zones", description: "Browse sport categories" },
      { name: "Training Plans", href: "/plans", description: "Structured programs" },
      { name: "AI Coach", href: "/ai-coach", description: "Smart coaching assistant" },
      { name: "Find Coaches", href: "/coaches", description: "Expert trainers" },
    ],
  },
  {
    label: "Community",
    items: [
      { name: "Guilds", href: "/guilds", description: "Join a team" },
      { name: "Community Feed", href: "/community", description: "Share & connect" },
      { name: "Leaderboards", href: "/leaderboards", description: "top performers" },
      { name: "Challenges", href: "/challenges", description: "Weekly competitions" },
    ],
  },
];

const directLinks = [
  { name: "Pricing", href: "#pricing" },
  { name: "Map", href: "/map", auth: true },
];

const ListItem = ({
  className,
  title,
  description,
  href,
  onClick,
}: {
  className?: string;
  title: string;
  description?: string;
  href: string;
  onClick?: () => void;
}) => {
  const isExternal = href.startsWith("#");

  const content = (
    <div
      className={cn(
        "block select-none rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
        className
      )}
    >
      <div className="text-sm font-medium leading-none text-foreground">{title}</div>
      {description && (
        <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1.5">
          {description}
        </p>
      )}
    </div>
  );

  if (isExternal) {
    return (
      <NavigationMenuLink asChild>
        <a href={href} onClick={onClick}>
          {content}
        </a>
      </NavigationMenuLink>
    );
  }

  return (
    <NavigationMenuLink asChild>
      <Link href={href} onClick={onClick}>
        {content}
      </Link>
    </NavigationMenuLink>
  );
};

import { useTranslation } from "react-i18next";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import CurrencySwitcher from "@/components/CurrencySwitcher";


const Navbar = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const { user, signOut } = useAuth();

  const navGroups: NavGroup[] = [
    {
      label: t("nav.explore"),
      items: [
        { name: t("nav.services"), href: "#services", description: t("nav.servicesDesc") },
        { name: t("nav.sportVideos"), href: "#sport-videos", description: t("nav.sportVideosDesc") },
        { name: t("nav.testimonials"), href: "#testimonials", description: t("nav.testimonialsDesc") },
      ],
      auth:false
    },
    {
      label: t("nav.training"),
      items: [
        { name: t("nav.zones"), href: "/zones", description: t("nav.zonesDesc") },
        { name: t("nav.plans"), href: "/plans", description: t("nav.plansDesc") },
        { name: t("nav.aiCoach"), href: "/ai-coach", description: t("nav.aiCoachDesc") },
        { name: t("nav.coaches"), href: "/coaches", description: t("nav.coachesDesc") },
      ],
            auth:true

    },
    {
      label: t("nav.community"),
      items: [
        { name: t("nav.guilds"), href: "/guilds", description: t("nav.guildsDesc") },
        { name: t("nav.communityFeed"), href: "/community", description: t("nav.communityFeedDesc") },
        { name: t("nav.leaderboards"), href: "/leaderboards", description: t("nav.leaderboardsDesc") },
        { name: t("nav.challenges"), href: "/challenges", description: t("nav.challengesDesc") },
      ],
            auth:true

    },
  ];

  const directLinks = [
    { name: t("nav.pricing"), href: "#pricing" },
    { name: t("nav.map"), href: "/map", auth: true },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleMobileGroup = (label: string) => {
    setOpenMobileGroup(openMobileGroup === label ? null : label);
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-[60] transition-all duration-500 border-b ${
        scrolled
          ? "bg-background border-border shadow-lg shadow-black/20"
          : "bg-secondary/95 backdrop-blur-md border-border/60"
      }`}
    >
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <span className="text-2xl font-heading font-bold text-foreground transition-transform duration-300 group-hover:scale-105">
              Train<span className="text-primary">With</span>Me
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center">
            <NavigationMenu>
              <NavigationMenuList className="gap-1">
                {/* Home */}
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <a
                      href="#home"
                      className="inline-flex h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-accent focus:bg-accent focus:text-accent-foreground focus:outline-none"
                    >
                      {t("nav.home")}
                    </a>
                  </NavigationMenuLink>
                </NavigationMenuItem>

                {/* Dropdown Groups */}
                {navGroups.map((group) => {
                  if (group.auth && !user) return null;
                  return (
                    <NavigationMenuItem key={group.label}>
                      <NavigationMenuTrigger className="bg-transparent text-muted-foreground hover:text-foreground hover:bg-accent data-[state=open]:bg-accent/50">
                        {group.label}
                      </NavigationMenuTrigger>
                      <NavigationMenuContent>
                        <ul className="grid w-[280px] gap-1 p-3">
                          {group.items.map((item) => (
                            <li key={item.name}>
                              <ListItem
                                title={item.name}
                                description={item.description}
                                href={item.href}
                              />
                            </li>
                          ))}
                        </ul>
                      </NavigationMenuContent>
                    </NavigationMenuItem>
                  );
                })}

                {/* Direct Links */}
                {directLinks.map((link) => {
                  if (link.auth && !user) return null;
                  return (
                  <NavigationMenuItem key={link.name}>
                    <NavigationMenuLink asChild>
                      {link.href.startsWith("#") ? (
                        <a
                          href={link.href}
                          className="inline-flex h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-accent focus:bg-accent focus:text-accent-foreground focus:outline-none"
                        >
                          {link.name}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="inline-flex h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-accent focus:bg-accent focus:text-accent-foreground focus:outline-none"
                        >
                          {link.name}
                        </Link>
                      )}
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                );
              })}
              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* CTA Button */}
          <div className="hidden lg:flex items-center gap-3">
            <CurrencySwitcher />
            <LanguageSwitcher />
            {user ? (
              <div className="flex items-center gap-3">
                <Link href="/dashboard">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 hover-scale">
                    {t("nav.dashboard")}
                  </Button>
                </Link>
                <button
                  onClick={() => { signOut(); }}
                  className={cn(buttonVariants({ variant: "ghost" }), "text-muted-foreground hover:text-foreground")}
                >
                  {t("nav.signOut")}
                </button>
              </div>
            ) : (
              <>
                <Link href="/auth">
                  <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
                    <LogIn className="w-4 h-4 mr-2" />
                    {t("auth.signIn")}
                  </Button>
                </Link>
                <Link href="/auth">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 hover-scale">
                    {t("auth.joinUs")}
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden text-foreground transition-transform duration-200 active:scale-90"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        <div
          className={`lg:hidden overflow-hidden transition-all duration-300 ${
            isOpen ? "max-h-[600px] opacity-100 pb-4 border-t border-border" : "max-h-0 opacity-0"
          }`}
        >
          <div className="flex flex-col gap-1 pt-4">
            {/* Home */}
            <a
              href="#home"
              className="text-muted-foreground hover:text-foreground transition-colors font-medium py-2 px-3 rounded-md hover:bg-accent"
              onClick={() => setIsOpen(false)}
            >
              {t("nav.home")}
            </a>

            {/* Dropdown Groups - Mobile Accordion */}
            {navGroups.map((group) => {
              if (group.auth && !user) return null;
              return (
                <div key={group.label}>
                  <button
                    className="flex items-center justify-between w-full text-muted-foreground hover:text-foreground transition-colors font-medium py-2 px-3 rounded-md hover:bg-accent"
                    onClick={() => toggleMobileGroup(group.label)}
                  >
                    {group.label}
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 transition-transform duration-200",
                        openMobileGroup === group.label && "rotate-180"
                      )}
                    />
                  </button>
                  <div
                    className={cn(
                      "overflow-hidden transition-all duration-200 pl-3",
                      openMobileGroup === group.label ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                    )}
                  >
                    {group.items.map((item) =>
                      item.href.startsWith("#") ? (
                        <a
                          key={item.name}
                          href={item.href}
                          className="block text-sm text-muted-foreground hover:text-foreground py-2 px-3 rounded-md hover:bg-accent transition-colors"
                          onClick={() => setIsOpen(false)}
                        >
                          <span className="font-medium">{item.name}</span>
                          {item.description && (
                            <span className="text-xs text-muted-foreground/70 ml-2">— {item.description}</span>
                          )}
                        </a>
                      ) : (
                        <Link
                          key={item.name}
                          href={item.href}
                          className="block text-sm text-muted-foreground hover:text-foreground py-2 px-3 rounded-md hover:bg-accent transition-colors"
                          onClick={() => setIsOpen(false)}
                        >
                          <span className="font-medium">{item.name}</span>
                          {item.description && (
                            <span className="text-xs text-muted-foreground/70 ml-2">— {item.description}</span>
                          )}
                        </Link>
                      )
                    )}
                  </div>
                </div>
              );
            })}

            {/* Direct Links */}
            {directLinks.map((link) =>
              link.href.startsWith("#") ? (
                <a
                  key={link.name}
                  href={link.href}
                  className="text-muted-foreground hover:text-foreground transition-colors font-medium py-2 px-3 rounded-md hover:bg-accent"
                  onClick={() => setIsOpen(false)}
                >
                  {link.name}
                </a>
              ) : (
                <Link
                  key={link.name}
                  href={link.href}
                  className="text-muted-foreground hover:text-foreground transition-colors font-medium py-2 px-3 rounded-md hover:bg-accent"
                  onClick={() => setIsOpen(false)}
                >
                  {link.name}
                </Link>
              )
            )}

            {/* CTA */}
            <div className="flex flex-col gap-3 mt-4 px-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">{t("nav.language")}</span>
                <div className="flex items-center gap-2">
                  <CurrencySwitcher />
                  <LanguageSwitcher />
                </div>
              </div>
              {user ? (
                <div className="flex flex-col gap-2 mt-2">
                  <Link href="/dashboard" onClick={() => setIsOpen(false)}>
                    <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold w-full">
                      {t("nav.dashboard")}
                    </Button>
                  </Link>
                  <button
                    onClick={() => {
                      signOut();
                      setIsOpen(false);
                    }}
                    className={cn(buttonVariants({ variant: "outline" }), "w-full text-muted-foreground hover:text-foreground")}
                  >
                    {t("nav.signOut")}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 mt-2">
                  <Link href="/auth" onClick={() => setIsOpen(false)}>
                    <Button variant="outline" className="w-full">
                      {t("auth.signIn")}
                    </Button>
                  </Link>
                  <Link href="/auth" onClick={() => setIsOpen(false)}>
                    <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold w-full">
                      {t("auth.joinUs")}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
