# =========================================================
# CAPSU CONNECT
# LAN CAMERA / MICROPHONE SETUP
# =========================================================

$Origin = "http://192.168.254.154:3000"

Write-Host ""
Write-Host "=============================================="
Write-Host "       CAPSU CONNECT LAN SETUP"
Write-Host "=============================================="
Write-Host ""

# ---------------------------------------------------------
# Check administrator privileges
# ---------------------------------------------------------

$currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()

$principal = New-Object `
    Security.Principal.WindowsPrincipal(
        $currentUser
    )

$isAdmin =
    $principal.IsInRole(
        [Security.Principal.WindowsBuiltInRole]::Administrator
    )

if (-not $isAdmin) {

    Write-Host ""
    Write-Host "ERROR:"
    Write-Host "This setup must be run as Administrator."
    Write-Host ""
    Write-Host "Right-click the BAT file and select:"
    Write-Host "Run as administrator"
    Write-Host ""

    pause

    exit 1
}


# ---------------------------------------------------------
# Chrome policy
# ---------------------------------------------------------

$PolicyPath =
    "HKLM:\SOFTWARE\Policies\Google\Chrome\OverrideSecurityRestrictionsOnInsecureOrigin"


Write-Host "CAPSU Connect origin:"
Write-Host $Origin
Write-Host ""

Write-Host "Creating Chrome policy..."

if (-not (Test-Path $PolicyPath)) {

    New-Item `
        -Path $PolicyPath `
        -Force |
        Out-Null
}


# ---------------------------------------------------------
# Remove previous CAPSU values
# ---------------------------------------------------------

try {

    $properties =
        Get-ItemProperty `
            -Path $PolicyPath `
            -ErrorAction Stop


    foreach (
        $property in
        $properties.PSObject.Properties
    ) {

        if (
            $property.Name `
            -notmatch "^PS"
        ) {

            Remove-ItemProperty `
                -Path $PolicyPath `
                -Name $property.Name `
                -ErrorAction SilentlyContinue
        }
    }

} catch {

    # Policy does not exist yet.
}


# ---------------------------------------------------------
# Add CAPSU origin
# ---------------------------------------------------------

New-ItemProperty `
    -Path $PolicyPath `
    -Name "1" `
    -Value $Origin `
    -PropertyType String `
    -Force |
    Out-Null


# ---------------------------------------------------------
# Also configure Chromium/Chrome command policy location
# ---------------------------------------------------------

$ChromePolicyRoot =
    "HKLM:\SOFTWARE\Policies\Google\Chrome"


if (-not (Test-Path $ChromePolicyRoot)) {

    New-Item `
        -Path $ChromePolicyRoot `
        -Force |
        Out-Null
}


# ---------------------------------------------------------
# Camera / microphone permission
#
# We DON'T automatically grant every website access.
# The user will still receive the normal browser
# permission prompt for CAPSU Connect.
# ---------------------------------------------------------

Write-Host ""
Write-Host "Chrome policy configured."
Write-Host ""


# ---------------------------------------------------------
# Close Chrome
# ---------------------------------------------------------

Write-Host "Closing Chrome..."

Get-Process `
    chrome `
    -ErrorAction SilentlyContinue |
    Stop-Process `
        -Force `
        -ErrorAction SilentlyContinue


Start-Sleep `
    -Seconds 2


# ---------------------------------------------------------
# Verify registry
# ---------------------------------------------------------

Write-Host ""
Write-Host "Verifying configuration..."
Write-Host ""

try {

    $result =
        Get-ItemProperty `
            -Path $PolicyPath `
            -Name "1"

    Write-Host "CAPSU origin configured:"
    Write-Host $result."1"

} catch {

    Write-Host "WARNING:"
    Write-Host "Unable to verify Chrome policy."

}


# ---------------------------------------------------------
# Finish
# ---------------------------------------------------------

Write-Host ""
Write-Host "=============================================="
Write-Host "       CAPSU CONNECT SETUP COMPLETE"
Write-Host "=============================================="
Write-Host ""

Write-Host "Open:"
Write-Host $Origin
Write-Host ""

Write-Host "Camera and microphone will be available"
Write-Host "for the configured CAPSU LAN origin."
Write-Host ""

Write-Host "If Chrome asks:"
Write-Host "Allow camera and microphone."
Write-Host ""

pause