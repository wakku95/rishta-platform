<?php

namespace App\Constants;

class ProfileOptions
{
    public const GENDERS = [
        'male' => 'Male',
        'female' => 'Female',
    ];

    public const RELIGIONS = [
        'Islam' => 'Islam',
        'Christianity' => 'Christianity',
        'Hinduism' => 'Hinduism',
        'Sikhism' => 'Sikhism',
        'Buddhism' => 'Buddhism',
        'Jainism' => 'Jainism',
        'Other' => 'Other',
        'No religion' => 'No religion',
        'Prefer not to say' => 'Prefer not to say',
    ];

    public const SECTS = [
        'Sunni' => 'Sunni',
        'Shia' => 'Shia',
        'Ahle-Hadith' => 'Ahle-Hadith',
        'Other' => 'Other',
        'Prefer not to say' => 'Prefer not to say',
    ];

    public const COUNTRIES = [
        'Pakistan' => 'Pakistan',
        'United Kingdom' => 'United Kingdom (UK)',
        'United States' => 'United States (USA)',
        'Canada' => 'Canada',
        'United Arab Emirates' => 'United Arab Emirates (UAE)',
        'Saudi Arabia' => 'Saudi Arabia (KSA)',
        'Australia' => 'Australia',
        'Qatar' => 'Qatar',
        'Kuwait' => 'Kuwait',
        'Oman' => 'Oman',
        'Bahrain' => 'Bahrain',
        'Germany' => 'Germany',
        'Italy' => 'Italy',
        'Spain' => 'Spain',
        'France' => 'France',
        'Norway' => 'Norway',
        'Ireland' => 'Ireland',
        'Malaysia' => 'Malaysia',
        'Turkey' => 'Turkey',
        'South Africa' => 'South Africa',
        'New Zealand' => 'New Zealand',
        'Other Overseas' => 'Other Overseas Country',
    ];

    public const CITIES = [
        'Karachi' => 'Karachi',
        'Lahore' => 'Lahore',
        'Islamabad' => 'Islamabad',
        'Rawalpindi' => 'Rawalpindi',
        'Faisalabad' => 'Faisalabad',
        'Multan' => 'Multan',
        'Peshawar' => 'Peshawar',
        'Quetta' => 'Quetta',
        'Hyderabad' => 'Hyderabad',
        'Gujranwala' => 'Gujranwala',
        'Sialkot' => 'Sialkot',
        'Bahawalpur' => 'Bahawalpur',
        'Sargodha' => 'Sargodha',
        'Abbottabad' => 'Abbottabad',
        'Sukkur' => 'Sukkur',
        'Other' => 'Other',
    ];

    public const EDUCATIONS = [
        'Matric / O-Level' => 'Matric / O-Level',
        'Intermediate / A-Level' => 'Intermediate / A-Level',
        'Diploma' => 'Diploma',
        "Bachelor's" => "Bachelor's",
        "Master's" => "Master's",
        'MPhil' => 'MPhil',
        'PhD' => 'PhD',
        'Other' => 'Other',
    ];

    public const EDUCATION_LEVELS = [
        'Matric / O-Level' => 10,
        'Intermediate / A-Level' => 20,
        'Diploma' => 25,
        "Bachelor's" => 30,
        "Master's" => 40,
        'MPhil' => 50,
        'PhD' => 60,
    ];

    /**
     * Get all education options that meet or exceed the specified minimum education level.
     *
     * @param string $minEducation
     * @return array<string>
     */
    public static function getEducationsAtOrAbove(string $minEducation): array
    {
        if (!isset(self::EDUCATION_LEVELS[$minEducation])) {
            return [$minEducation];
        }

        $minLevel = self::EDUCATION_LEVELS[$minEducation];
        $qualifying = [];

        foreach (self::EDUCATION_LEVELS as $education => $level) {
            if ($level >= $minLevel) {
                $qualifying[] = $education;
            }
        }

        return $qualifying;
    }

    public const PROFESSIONS = [
        'Student' => 'Student',
        'Software / IT' => 'Software / IT',
        'Engineering' => 'Engineering',
        'Medical / Healthcare' => 'Medical / Healthcare',
        'Education' => 'Education',
        'Business' => 'Business',
        'Finance / Banking' => 'Finance / Banking',
        'Government' => 'Government',
        'Law' => 'Law',
        'Marketing / Sales' => 'Marketing / Sales',
        'Freelance / Self-employed' => 'Freelance / Self-employed',
        'Skilled Professional' => 'Skilled Professional',
        'Homemaker' => 'Homemaker',
        'Retired' => 'Retired',
        'Other' => 'Other',
    ];

    public const MARITAL_STATUSES = [
        'never_married' => 'Never Married',
        'divorced' => 'Divorced',
        'widowed' => 'Widowed',
        'separated' => 'Separated',
        'married' => 'Married (2nd / 3rd Marriage)',
    ];

    public const MANAGED_BY = [
        'myself' => 'Myself',
        'parent' => 'Parent',
        'sibling' => 'Brother / Sister',
        'guardian' => 'Guardian',
        'family' => 'Other Family Member',
    ];

    /**
     * Return all canonical options as an associative array.
     */
    public static function all(): array
    {
        return [
            'genders' => static::formatOptions(static::GENDERS),
            'religions' => static::formatOptions(static::RELIGIONS),
            'sects' => static::formatOptions(static::SECTS),
            'countries' => static::formatOptions(static::COUNTRIES),
            'cities' => static::formatOptions(static::CITIES),
            'educations' => static::formatOptions(static::EDUCATIONS),
            'professions' => static::formatOptions(static::PROFESSIONS),
            'marital_statuses' => static::formatOptions(static::MARITAL_STATUSES),
            'managed_by' => static::formatOptions(static::MANAGED_BY),
        ];
    }

    private static function formatOptions(array $items): array
    {
        $result = [];
        foreach ($items as $value => $label) {
            $result[] = [
                'value' => (string) $value,
                'label' => $label,
            ];
        }
        return $result;
    }

    /**
     * Normalize user-entered Date of Birth strings into strict YYYY-MM-DD format.
     * Supports common Pakistani formats (DD/MM/YYYY, DD-MM-YYYY, text months) and strips
     * accidental placeholder prefixes ("e.g.") without rolling over invalid calendar dates.
     */
    public static function normalizeDateOfBirth(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $clean = trim($value);
        if ($clean === '') {
            return '';
        }

        // Strip accidental placeholder prefixes ("e.g.", "e. g.", "e.g") and trailing punctuation
        $clean = (string) preg_replace('/^(?:e\.?\s*g\.?\s*[:\-]?\s*)+/i', '', $clean);
        $clean = trim($clean, " \t\n\r\0\x0B,.");
        $clean = (string) preg_replace('/\s+/', ' ', $clean);

        $formats = [
            '!Y-m-d',
            '!Y-n-j',
            '!Y.m.d',
            '!Y.n.j',
            '!Y/m/d',
            '!Y/n/j',
            '!d/m/Y',
            '!j/n/Y',
            '!d-m-Y',
            '!j-n-Y',
            '!d.m.Y',
            '!j.n.Y',
            '!m/d/Y',
            '!n/j/Y',
            '!d M Y',
            '!j M Y',
            '!d F Y',
            '!j F Y',
            '!d-M-Y',
            '!j-M-Y',
            '!dMY',
            '!jMY',
            '!F Y.m.d',
            '!F Y.n.j',
            '!M Y.m.d',
            '!M Y.n.j',
        ];

        foreach ($formats as $format) {
            try {
                $dt = \Carbon\Carbon::createFromFormat($format, $clean);
                $errors = \Carbon\Carbon::getLastErrors();
                if (
                    $dt !== false &&
                    ($errors === false || (($errors['warning_count'] ?? 0) === 0 && ($errors['error_count'] ?? 0) === 0))
                ) {
                    return $dt->format('Y-m-d');
                }
            } catch (\Throwable) {
                // Try next format
            }
        }

        return $clean;
    }
}
