import type {
  ComponentPropsWithoutRef,
  ElementType,
  ReactNode,
} from "react";

import { cn } from "@/lib/utils";

type CardPadding =
  | "none"
  | "small"
  | "medium"
  | "large";

type CardProps<T extends ElementType = "div"> = {
  as?: T;
  children: ReactNode;
  className?: string;
  padding?: CardPadding;
} & Omit<
  ComponentPropsWithoutRef<T>,
  "as" | "children" | "className"
>;

const paddingClasses: Record<CardPadding, string> = {
  none: "",
  small: "p-4",
  medium: "p-5 sm:p-6",
  large: "p-6 sm:p-8",
};

export function Card<T extends ElementType = "div">({
  as,
  children,
  className,
  padding = "medium",
  ...props
}: CardProps<T>) {
  const Component = as ?? "div";

  return (
    <Component
      className={cn(
        "rounded-2xl border border-slate-200 bg-white shadow-sm",
        paddingClasses[padding],
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

type CardHeaderProps = {
  children: ReactNode;
  className?: string;
};

export function CardHeader({
  children,
  className,
}: CardHeaderProps) {
  return (
    <div className={cn("mb-5", className)}>
      {children}
    </div>
  );
}

type CardTitleProps = {
  children: ReactNode;
  className?: string;
  as?: "h2" | "h3";
};

export function CardTitle({
  children,
  className,
  as: Component = "h2",
}: CardTitleProps) {
  return (
    <Component
      className={cn(
        "text-xl font-black text-slate-950 sm:text-2xl",
        className,
      )}
    >
      {children}
    </Component>
  );
}

type CardDescriptionProps = {
  children: ReactNode;
  className?: string;
};

export function CardDescription({
  children,
  className,
}: CardDescriptionProps) {
  return (
    <p
      className={cn(
        "mt-2 text-sm leading-6 text-slate-500",
        className,
      )}
    >
      {children}
    </p>
  );
}

type CardContentProps = {
  children: ReactNode;
  className?: string;
};

export function CardContent({
  children,
  className,
}: CardContentProps) {
  return (
    <div className={className}>
      {children}
    </div>
  );
}

type CardFooterProps = {
  children: ReactNode;
  className?: string;
};

export function CardFooter({
  children,
  className,
}: CardFooterProps) {
  return (
    <div
      className={cn(
        "mt-6 flex flex-wrap items-center gap-3",
        className,
      )}
    >
      {children}
    </div>
  );
}