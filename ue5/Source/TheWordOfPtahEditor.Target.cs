// Copyright (c) 2026 Douglas P. Stoothoff.
using UnrealBuildTool;
public class TheWordOfPtahEditorTarget : TargetRules
{
    public TheWordOfPtahEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        bOverrideBuildEnvironment = true;
        ExtraModuleNames.Add("TheWordOfPtah");
    }
}
