// Copyright (c) 2026 Douglas P. Stoothoff.
#include "PtahKernelLibrary.h"
#include "ptah_kernel.h"

int32 UPtahKernelLibrary::KernelVersion()
{
	return static_cast<int32>(ptah_kernel_version());
}

int32 UPtahKernelLibrary::Likeness(const TArray<int32>& WorldTraits, const TArray<int32>& CoreTraits)
{
	auto At = [](const TArray<int32>& Arr, int32 Idx) -> int32 {
		return Arr.IsValidIndex(Idx) ? Arr[Idx] : 0;
	};
	return ptah_likeness_16(
		At(WorldTraits, 0), At(WorldTraits, 1), At(WorldTraits, 2), At(WorldTraits, 3),
		At(WorldTraits, 4), At(WorldTraits, 5), At(WorldTraits, 6), At(WorldTraits, 7),
		At(CoreTraits, 0),  At(CoreTraits, 1),  At(CoreTraits, 2),  At(CoreTraits, 3),
		At(CoreTraits, 4),  At(CoreTraits, 5),  At(CoreTraits, 6),  At(CoreTraits, 7));
}

bool UPtahKernelLibrary::SelfTest(FString& OutReport)
{
	struct FVec { uint8 A[8]; uint8 B[8]; int32 Want; };
	static const FVec Cases[8] = {
		{ {0,0,0,0,0,0,0,0},           {0,0,0,0,0,0,0,0},           1000 },
		{ {10,20,30,40,50,60,70,80},   {10,20,30,40,50,60,70,80},   1000 },
		{ {255,0,0,0,0,0,0,0},         {0,255,0,0,0,0,0,0},            0 },
		{ {12,7,0,31,5,9,2,18},        {10,10,10,10,10,10,10,10},    647 },
		{ {40,0,3,0,25,1,0,60},        {20,20,20,20,20,20,20,20},    443 },
		{ {1,1,1,1,1,1,1,1},           {255,255,255,255,255,255,255,255}, 8 },
		{ {3,1,4,1,5,9,2,6},           {2,7,1,8,2,8,1,8},            648 },
		{ {100,90,80,70,60,50,40,30},  {30,40,50,60,70,80,90,100},   693 },
	};

	bool bOk = (ptah_kernel_version() == 50u);
	for (int32 i = 0; i < 8; ++i)
	{
		bOk &= (ptah_likeness_u8(Cases[i].A, Cases[i].B) == Cases[i].Want);
	}
	OutReport = bOk
		? TEXT("THE WORD OF PTAH: UE5 native kernel parity OK (8/8)")
		: TEXT("THE WORD OF PTAH: UE5 native kernel parity FAILED");
	return bOk;
}
