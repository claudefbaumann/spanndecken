"use client";

import { Printer } from "lucide-react";
import { Button } from "./ui/controls";

export function PrintButton() {
  return <Button onClick={() => window.print()}><Printer size={17} aria-hidden /> Drucken oder als PDF sichern</Button>;
}
