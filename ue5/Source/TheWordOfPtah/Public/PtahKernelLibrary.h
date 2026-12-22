// Copyright (c) 2026 Douglas P. Stoothoff.
#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "PtahKernelLibrary.generated.h"

/**
 * Blueprint face of THE WORD OF PTAH integer likeness kernel.
 * Uses the exact byte-identical C99 source compiled to wasm32-freestanding.
 */
UCLASS()
class THEWORDOFPTAH_API UPtahKernelLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()
public:
	/** Kernel contract version (50 = v0.50). */
	UFUNCTION(BlueprintPure, Category = "The Word of Ptah|Kernel")
	static int32 KernelVersion();

	/** Integer Bray-Curtis likeness in permille (0..1000) for two 8-element trait arrays (0..255). */
	UFUNCTION(BlueprintPure, Category = "The Word of Ptah|Kernel")
	static int32 Likeness(const TArray<int32>& WorldTraits, const TArray<int32>& CoreTraits);

	/** Run all eight AGENTS.md parity vectors natively and report pass/fail. */
	UFUNCTION(BlueprintCallable, Category = "The Word of Ptah|Kernel")
	static bool SelfTest(FString& OutReport);
};
