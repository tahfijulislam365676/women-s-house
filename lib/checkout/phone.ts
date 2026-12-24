/** Returns the mobile number as 01XXXXXXXXX, or null when it is not a valid Bangladeshi mobile number. */
export function normalizePhone(input: string): string | null {
    const digits = input.replace(/[\s\-()]/g, "");
    const match = /^(?:\+?88)?(01[3-9]\d{8})$/.exec(digits);
    return match ? match[1] : null;
}
