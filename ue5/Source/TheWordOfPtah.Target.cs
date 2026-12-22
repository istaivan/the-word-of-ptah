// Copyright (c) 2026 Douglas P. Stoothoff.
using UnrealBuildTool;
public class TheWordOfPtahTarget : TargetRules
{
    public TheWordOfPtahTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        bOverrideBuildEnvironment = true;
        ExtraModuleNames.Add("TheWordOfPtah");
    }
}
