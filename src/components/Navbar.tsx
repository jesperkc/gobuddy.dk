"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { MenuIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { isBrowser } from "@/lib/ssr-utils";
import { useUserProfileStore } from "@/store/userProfile";
import { useNotificationsStore } from "@/store/notifications";
import { useNotificationsSync } from "@/lib/useNotificationsSync";
import { NotificationBell } from "./NotificationBell";

// Initials for the avatar fallback, e.g. "Jesper Klitgaard" -> "JK"
const getInitials = (name?: string) =>
  name
    ?.split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

interface UserMenuProps {
  userName?: string;
  userEmail?: string;
  userAvatar?: string;
  isAdmin?: boolean;
  handleLogout?: () => void;
}

// User menu (signed in) or login button (signed out)
const UserMenu = ({ userName, userEmail, userAvatar, isAdmin, handleLogout }: UserMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        variant="ghost"
        className="h-10 w-10 p-0 hover:bg-transparent"
      >
        <Avatar className="h-10 w-10">
          <AvatarImage src={userAvatar} alt={userName} />
          <AvatarFallback className="text-sm font-semibold">{getInitials(userName)}</AvatarFallback>
        </Avatar>
        <span className="sr-only">Brugermenu</span>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-56">
      <DropdownMenuLabel className="font-normal">
        <div className="flex flex-col space-y-1">
          <p className="font-medium leading-none">{userName}</p>
          <p className="text-xs leading-none text-muted-foreground">{userEmail}</p>
        </div>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem asChild>
          <Link to="/profile">Min Profil</Link>
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link to="/godaddy">Admin Dashboard</Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => handleLogout?.()}>Log ud</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

// Types
export interface NavbarNavItem {
  href: string;
  hash?: string;
  label: string;
  icon?: React.ReactNode;
}

export interface NavbarProps extends React.HTMLAttributes<HTMLElement> {
  navigationLinks?: NavbarNavItem[];
  userAvatar?: string;
  /** Links shown instead of `navigationLinks` when nobody is signed in */
  visitorLinks?: NavbarNavItem[];
  /** Max-width class for the inner container, should match the page content width */
  containerClassName?: string;
}

export const Navbar = React.forwardRef<HTMLElement, NavbarProps>(
  ({ className, navigationLinks = [], visitorLinks, userAvatar, containerClassName = "max-w-6xl", ...props }, ref) => {
    const [mobileOpen, setMobileOpen] = useState(false);
    const { logout, user, isAdmin, loading } = useAuth();
    const { profile, loadProfile } = useUserProfileStore();
    const navigate = useNavigate();
    useNotificationsSync(user?.id);
    const unreadMessages = useNotificationsStore((s) => s.unreadMessages);
    // "Beskeder (3)": a plain count, the red badge is for the bell
    const label = (item: NavbarNavItem) =>
      item.href === "/chat" && unreadMessages > 0 ? `${item.label} (${unreadMessages})` : item.label;

    // Visitors get their own menu. Show no links until we know who is here.
    const isVisitor = !loading && !user;
    const links = !visitorLinks ? navigationLinks : loading ? [] : user ? navigationLinks : visitorLinks;

    const handleLogout = async () => {
      setMobileOpen(false);
      await logout();
      navigate({ to: "/" });
    };

    useEffect(() => {
      if (user && !profile) {
        loadProfile(user);
      }
    }, [user, profile, loadProfile]);

    return (
      <header
        ref={ref}
        className={cn("sticky top-0 z-50 w-full border-b border-rule bg-white dark:bg-black [&_*]:no-underline", className)}
        {...props}
      >
        <div className={cn("mx-auto flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8", containerClassName)}>
          {/* Left: mobile menu + logo */}
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <MenuIcon />
                  <span className="sr-only">Åbn menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetHeader>
                  <SheetTitle>
                    <span className="font-mark text-[26px]">gobuddy</span>
                  </SheetTitle>
                  <SheetDescription className="sr-only">Navigation</SheetDescription>
                </SheetHeader>
                <nav className="flex flex-col gap-1 px-4">
                  {links.map((item) => (
                    <Link
                      key={item.href + (item.hash ?? "")}
                      to={item.href}
                      hash={item.hash}
                      onClick={() => setMobileOpen(false)}
                      activeOptions={{ exact: item.href === "/godaddy" }}
                      activeProps={{ className: "bg-accent text-accent-foreground" }}
                      inactiveProps={{ className: "text-muted-foreground" }}
                      className="flex items-center gap-3 rounded-md px-3 py-2 font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      {item.icon}
                      {label(item)}
                    </Link>
                  ))}
                  {visitorLinks && isVisitor && (
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-md px-3 py-2 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      Log ind
                    </Link>
                  )}
                </nav>
              </SheetContent>
            </Sheet>

            <Link to="/" className="flex items-center font-mark text-[26px] leading-[1.6] text-ink dark:text-white">
              gobuddy
            </Link>
          </div>

          {/* Center: desktop navigation */}
          <NavigationMenu className="hidden md:flex">
            <NavigationMenuList>
              {links.map((item) => (
                <NavigationMenuItem key={item.href + (item.hash ?? "")}>
                  <NavigationMenuLink asChild>
                    <Link
                      to={item.href}
                      hash={item.hash}
                      activeOptions={{ exact: item.href === "/godaddy", includeHash: Boolean(item.hash) }}
                      activeProps={{ className: "font-semibold text-ink border-ink" }}
                      inactiveProps={{ className: "text-ink border-transparent" }}
                      className={cn(navigationMenuTriggerStyle(), "gap-2 rounded-none border-b-[1.5px] bg-transparent px-1 mx-2 hover:bg-transparent focus:bg-transparent data-[active]:bg-transparent")}
                    >
                      {item.icon}
                      {label(item)}
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>

          {/* Right: user menu */}
          <div className="flex items-center gap-2">
            {isBrowser && user && <NotificationBell />}
            {isBrowser && user ? (
              <UserMenu
                userName={profile?.first_name}
                userEmail={profile?.email}
                userAvatar={userAvatar}
                isAdmin={isAdmin}
                handleLogout={handleLogout}
              />
            ) : visitorLinks ? (
              isVisitor && (
                <>
                  <Button asChild size="sm" variant="ghost" className="hidden md:inline-flex">
                    <Link to="/login">Log ind</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link to="/interests">Opret profil</Link>
                  </Button>
                </>
              )
            ) : (
              <Button asChild size="sm">
                <Link to="/login">Log ind</Link>
              </Button>
            )}
          </div>
        </div>
      </header>
    );
  },
);

Navbar.displayName = "Navbar";

export { UserMenu };
