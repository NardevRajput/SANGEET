!include "MUI2.nsh"
!include "nsDialogs.nsh"
!include "LogicLib.nsh"

!ifndef BUILD_UNINSTALLER

Var DesktopShortcut
Var StartMenuShortcut
Var StartupShortcut
Var LaunchAfterInstall
Var DesktopState
Var StartMenuState
Var StartupState
Var LaunchState
Var Dialog

!macro customWelcomePage
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customPageAfterChangeDir
  Page custom SangeetOptionsPage SangeetOptionsPageLeave
!macroend

Function SangeetOptionsPage
  nsDialogs::Create 1018
  Pop $Dialog

  ${NSD_CreateLabel} 0 0 100% 20u "Choose how you want to configure SANGEET:"
  Pop $0

  ${NSD_CreateCheckbox} 0 35u 100% 16u "Create Desktop shortcut"
  Pop $DesktopShortcut
  ${NSD_SetState} $DesktopShortcut ${BST_UNCHECKED}

  ${NSD_CreateCheckbox} 0 60u 100% 16u "Create Start Menu shortcut"
  Pop $StartMenuShortcut
  ${NSD_SetState} $StartMenuShortcut ${BST_CHECKED}

  ${NSD_CreateCheckbox} 0 85u 100% 16u "Launch SANGEET when Windows starts"
  Pop $StartupShortcut
  ${NSD_SetState} $StartupShortcut ${BST_UNCHECKED}

  ${NSD_CreateCheckbox} 0 110u 100% 16u "Launch SANGEET after installation"
  Pop $LaunchAfterInstall
  ${NSD_SetState} $LaunchAfterInstall ${BST_CHECKED}

  nsDialogs::Show
FunctionEnd

Function SangeetOptionsPageLeave
  ${NSD_GetState} $DesktopShortcut $DesktopState
  ${NSD_GetState} $StartMenuShortcut $StartMenuState
  ${NSD_GetState} $StartupShortcut $StartupState
  ${NSD_GetState} $LaunchAfterInstall $LaunchState
FunctionEnd

!endif

!macro customInstall
  ${if} $DesktopState == ${BST_CHECKED}
    CreateShortCut "$DESKTOP\SANGEET.lnk" "$INSTDIR\SANGEET.exe"
  ${endif}

  ${if} $StartMenuState == ${BST_CHECKED}
    CreateDirectory "$SMPROGRAMS\SANGEET"
    CreateShortCut "$SMPROGRAMS\SANGEET\SANGEET.lnk" "$INSTDIR\SANGEET.exe"
  ${endif}

  ${if} $StartupState == ${BST_CHECKED}
    CreateShortCut "$SMSTARTUP\SANGEET.lnk" "$INSTDIR\SANGEET.exe"
  ${endif}

  ${if} $LaunchState == ${BST_CHECKED}
    Exec '"$INSTDIR\SANGEET.exe"'
  ${endif}
!macroend

!macro customUnInstall
  Delete "$DESKTOP\SANGEET.lnk"
  Delete "$SMSTARTUP\SANGEET.lnk"
  Delete "$SMPROGRAMS\SANGEET\SANGEET.lnk"
  RMDir "$SMPROGRAMS\SANGEET"
!macroend

!macro customUnInstallSection
  Section /o "un.Delete SANGEET local app data"
    RMDir /r "$APPDATA\SANGEET"
    RMDir /r "$LOCALAPPDATA\SANGEET"
  SectionEnd
!macroend
