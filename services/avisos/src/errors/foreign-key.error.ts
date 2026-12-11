export function isForeignKeyViolation(error: unknown): boolean {
    const err = error as { code?: string; cause?: { code?: string } } | null;
    return err?.code === '23503' || err?.cause?.code === '23503';
}
