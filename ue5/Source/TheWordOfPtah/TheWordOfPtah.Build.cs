// Copyright (c) 2026 Douglas P. Stoothoff.
using UnrealBuildTool;

public class TheWordOfPtah : ModuleRules
{
	public TheWordOfPtah(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

		// Private/ptah_kernel.c is a byte-identical copy of the C99 kernel compiled to
		// wasm32-freestanding for the browser build.
		CStandard   = CStandardVersion.C99;
		CppStandard = CppStandardVersion.Cpp20;

		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine" });
	}
}
