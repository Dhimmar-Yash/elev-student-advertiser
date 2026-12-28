"use client";

import React, { useState } from "react";
import { AlertCircle, Plus, X } from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/alert";
import {
  PHONE_MAX_DIGITS,
  parseAndValidatePhoneList,
  validatePhoneNumber,
} from "@/lib/validation";

interface PhoneNumbersInputProps {
  values: string[];
  onChange: (nextValues: string[]) => void;
  label?: string;
  placeholder?: string;
  addButtonLabel?: string;
  externalError?: string | null;
  onValidationStateChange?: (hasError: boolean, message: string | null) => void;
}

export default function PhoneNumbersInput({
  values,
  onChange,
  label,
  placeholder,
  addButtonLabel,
  externalError = null,
  onValidationStateChange,
}: PhoneNumbersInputProps) {
  const { t } = useCRMStore();
  const [inputValue, setInputValue] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setValidationError = (msg: string | null) => {
    setErrorMessage(msg);
    onValidationStateChange?.(Boolean(msg), msg);
  };

  const formatSingleError = (errorKey?: "empty" | "nonNumeric" | "tooLong"): string => {
    if (errorKey === "tooLong") return t.common.phoneValidationMaxDigits;
    return t.common.phoneValidationNumeric;
  };

  const handleInputChange = (raw: string) => {
    if (raw === "") {
      setInputValue("");
      setValidationError(null);
      return;
    }

    if (!/^\d+$/.test(raw)) {
      setValidationError(t.common.phoneValidationNumeric);
      return;
    }

    if (raw.length > PHONE_MAX_DIGITS) {
      setValidationError(t.common.phoneValidationMaxDigits);
      return;
    }

    setInputValue(raw);
    setValidationError(null);
  };

  const handleAdd = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    const result = validatePhoneNumber(trimmed);
    if (!result.valid) {
      setValidationError(formatSingleError(result.errorKey));
      return;
    }

    if (!values.includes(result.value)) {
      onChange([...values, result.value]);
    }
    setInputValue("");
    setValidationError(null);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData("text");
    if (!pastedText) return;

    e.preventDefault();
    const { validNumbers, invalidEntries, hasErrors } =
      parseAndValidatePhoneList(pastedText);

    const hasDelimiters = /[\n,;\t]/.test(pastedText);

    if (hasDelimiters || validNumbers.length > 1) {
      const merged = Array.from(new Set([...values, ...validNumbers]));
      if (validNumbers.length > 0) {
        onChange(merged);
      }
      if (hasErrors) {
        const badList = invalidEntries.map((entry) => entry.value).join(", ");
        setValidationError(`${t.common.phoneValidationInvalidEntries} ${badList}`);
      } else {
        setInputValue("");
        setValidationError(null);
      }
      return;
    }

    const singleToken = pastedText.trim();
    const check = validatePhoneNumber(singleToken);
    if (!check.valid) {
      setValidationError(
        `${formatSingleError(check.errorKey)} (${singleToken})`
      );
      return;
    }

    setInputValue(check.value);
    setValidationError(null);
  };

  const handleRemove = (phoneToRemove: string) => {
    onChange(values.filter((phone) => phone !== phoneToRemove));
  };

  const displayError = errorMessage || externalError;

  return (
    <div>
      {label && (
        <Label>
          {label} ({values.length})
        </Label>
      )}
      <div className="flex gap-2">
        <Input
          type="text"
          inputMode="numeric"
          maxLength={PHONE_MAX_DIGITS}
          value={inputValue}
          onChange={(e) => handleInputChange(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder ?? t.liveAds.form.phonePlaceholder}
          className={
            displayError
              ? "flex-1 border-[#DC2626] focus:border-[#DC2626]"
              : "flex-1"
          }
        />
        <Button type="button" variant="secondary" onClick={handleAdd}>
          <Plus className="w-4 h-4" />
          {addButtonLabel ?? t.liveAds.form.addPhone}
        </Button>
      </div>

      {displayError && (
        <Alert variant="destructive" className="mt-2 py-2 px-3 text-[12px] font-medium">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{displayError}</span>
        </Alert>
      )}

      {values.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {values.map((phone) => (
            <Badge
              key={phone}
              variant="outline"
              className="gap-1.5 px-2.5 py-1 rounded-lg bg-[#EFF6FF] border-[#BFDBFE] text-[12px] font-mono text-[#1D4ED8]"
            >
              {phone}
              <button
                type="button"
                onClick={() => handleRemove(phone)}
                className="text-[#64748B] hover:text-[#DC2626]"
                aria-label={`Remove ${phone}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
